
"use client";

import { 
  ChevronUp, 
  ChevronDown, 
  CheckCircle2, 
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  UserCheck,
  GraduationCap,
  Award
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useFirestore, useUser, useCollection, useMemoFirebase, useDoc } from "@/firebase";
import { collection, query, where, orderBy, addDoc, serverTimestamp, doc, updateDoc, increment, setDoc } from "firebase/firestore";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";

interface AnswerListProps {
  questionId: string;
  questionOwnerId: string;
}

function CommentSection({ answerId }: { answerId: string }) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const commentsQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'comments'),
      where('answerId', '==', answerId),
      orderBy('createdAt', 'asc')
    );
  }, [db, answerId]);

  const { data: comments } = useCollection(commentsQuery);

  const handlePostComment = async () => {
    if (!user) {
      toast({ title: "Auth Required", description: "Sign in to comment." });
      return;
    }
    if (!comment.trim()) return;

    setIsSubmitting(true);
    const commentData = {
      answerId,
      userId: user.uid,
      content: comment,
      createdAt: serverTimestamp(),
      author: {
        name: user.displayName,
        avatar: user.photoURL,
      }
    };

    addDoc(collection(db, 'comments'), commentData)
      .then(() => setComment(""))
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: 'comments',
          operation: 'create',
          requestResourceData: commentData
        }));
      })
      .finally(() => setIsSubmitting(false));
  };

  return (
    <div className="mt-4 pt-4 border-t space-y-4">
      <div className="space-y-3">
        {comments?.map((c) => (
          <div key={c.id} className="flex gap-2 text-xs">
            <Avatar className="h-6 w-6">
              <AvatarImage src={c.author?.avatar} />
              <AvatarFallback>{c.author?.name?.[0]}</AvatarFallback>
            </Avatar>
            <div className="flex-1 bg-secondary/30 rounded-xl p-2">
              <span className="font-bold mr-2">{c.author?.name}</span>
              <span className="text-muted-foreground">{c.content}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Input 
          placeholder="Add a comment..." 
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="h-8 text-xs rounded-lg"
        />
        <Button 
          size="sm" 
          className="h-8 w-8 p-0 rounded-lg" 
          onClick={handlePostComment}
          disabled={isSubmitting || !comment.trim()}
        >
          <Send className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

export function AnswerList({ questionId, questionOwnerId }: AnswerListProps) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profileData } = useDoc(userDocRef);
  const isTeacher = profileData?.role === 'teacher';

  const [newAnswer, setNewAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});

  const answersQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'answers'),
      where('questionId', '==', questionId),
      orderBy('createdAt', 'desc')
    );
  }, [db, questionId]);

  const { data: answers, isLoading } = useCollection(answersQuery);

  const toggleComments = (id: string) => {
    setShowComments(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePostAnswer = async () => {
    if (!user) {
      toast({ title: "Auth Required", description: "Please sign in." });
      return;
    }
    if (!newAnswer.trim()) return;

    setIsSubmitting(true);
    const answerData = {
      questionId,
      userId: user.uid,
      questionOwnerId,
      content: newAnswer,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      upvoteCount: 0,
      downvoteCount: 0,
      isBestAnswer: false,
      isAIGenerated: false,
      isOfficial: isTeacher,
      author: {
        name: user.displayName,
        avatar: user.photoURL,
        role: profileData?.role
      }
    };

    addDoc(collection(db, 'answers'), answerData)
      .then(async () => {
        // Teachers get more points for posting solutions
        updateDoc(doc(db, 'users', user.uid), { points: increment(isTeacher ? 20 : 5) }).catch(() => {});
        updateDoc(doc(db, 'questions', questionId), { answerCount: increment(1) }).catch(() => {});
        setNewAnswer("");
        toast({ title: isTeacher ? "Official Solution Published!" : "Answer Posted!" });
      })
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: 'answers',
          operation: 'create',
          requestResourceData: answerData
        }));
      })
      .finally(() => setIsSubmitting(false));
  };

  const handleVerify = async (answer: any) => {
    if (!isTeacher) return;
    
    updateDoc(doc(db, 'answers', answer.id), {
      isTrusted: true,
      verifiedBy: user?.uid
    }).then(() => {
      // Award teacher points for verification
      updateDoc(doc(db, 'users', user?.uid!), { points: increment(15) }).catch(() => {});
      toast({ 
        title: "Expert Verification Added!", 
        description: "This answer is now marked as Trusted by an Educator (+15 pts awarded)." 
      });
    }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: `answers/${answer.id}`,
        operation: 'update',
        requestResourceData: { isTrusted: true }
      }));
    });
  };

  const markBestAnswer = async (answer: any) => {
    if (user?.uid !== questionOwnerId) return;
    
    updateDoc(doc(db, 'answers', answer.id), { isBestAnswer: true }).catch(() => {});
    updateDoc(doc(db, 'questions', questionId), { isSolved: true, bestAnswerId: answer.id }).catch(() => {});
    toast({ title: "Best Answer Selected!" });
  };

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary h-8 w-8" /></div>;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {answers?.map((answer) => (
          <Card key={answer.id} className={`border-none shadow-sm relative overflow-hidden transition-all ${answer.isBestAnswer ? 'ring-2 ring-green-500 bg-green-50/30' : answer.isOfficial ? 'ring-2 ring-primary bg-primary/5' : answer.isTrusted ? 'ring-2 ring-primary/20 bg-primary/5' : 'bg-white'}`}>
            {answer.isBestAnswer && (
              <div className="absolute top-0 right-0 bg-green-500 text-white px-4 py-1.5 rounded-bl-2xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-lg">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Best Answer
              </div>
            )}
            {answer.isOfficial && (
              <div className="absolute top-0 right-0 bg-primary text-white px-4 py-1.5 rounded-bl-2xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Official Solution
              </div>
            )}
            {answer.isTrusted && !answer.isOfficial && !answer.isBestAnswer && (
              <div className="absolute top-0 right-0 bg-accent text-white px-4 py-1.5 rounded-bl-2xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5" />
                Educator Trusted
              </div>
            )}
            
            <CardContent className="p-6">
              <div className="flex gap-6">
                <div className="flex flex-col items-center gap-2">
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-primary/10">
                    <ChevronUp className="h-6 w-6" />
                  </Button>
                  <span className="text-lg font-bold">{(answer.upvoteCount || 0) - (answer.downvoteCount || 0)}</span>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-destructive/10">
                    <ChevronDown className="h-6 w-6" />
                  </Button>
                </div>
                
                <div className="flex-1 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                        <AvatarImage src={answer.author?.avatar || ''} />
                        <AvatarFallback>{answer.author?.name?.[0] || 'U'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold leading-none">{answer.author?.name || 'Anonymous Solver'}</p>
                          {answer.author?.role === 'teacher' && (
                            <Badge className="bg-primary text-white text-[8px] h-4 border-none font-bold tracking-widest px-1.5">
                              VERIFIED TEACHER
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-muted-foreground font-bold uppercase">
                            {answer.createdAt?.toDate ? answer.createdAt.toDate().toLocaleDateString() : 'Recently'}
                          </span>
                          {answer.isAIGenerated && (
                            <Badge variant="secondary" className="text-[9px] h-4 uppercase bg-primary/10 text-primary border-none">
                              AI AGENT
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isTeacher && !answer.isTrusted && !answer.isOfficial && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleVerify(answer)}
                          className="rounded-full text-[10px] font-bold h-8 border-primary/50 text-primary hover:bg-primary hover:text-white transition-all shadow-sm"
                        >
                          <UserCheck className="h-3.5 w-3.5 mr-1.5" />
                          Verify Accuracy
                        </Button>
                      )}
                      {user?.uid === questionOwnerId && !answer.isBestAnswer && (
                        <Button variant="outline" size="sm" onClick={() => markBestAnswer(answer)} className="rounded-full text-[10px] font-bold h-8 border-green-500/50 text-green-600 hover:bg-green-500 hover:text-white">
                          Mark as Best
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap leading-relaxed font-medium">
                    {answer.content}
                  </div>

                  <div className="flex items-center gap-4">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => toggleComments(answer.id)}
                      className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-primary"
                    >
                      <MessageSquare className="h-3 w-3 mr-1" />
                      {showComments[answer.id] ? "Hide Discussion" : "Discuss"}
                    </Button>
                  </div>

                  {showComments[answer.id] && <CommentSection answerId={answer.id} />}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4 pt-6 border-t border-border/50">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-headline font-bold">
            {isTeacher ? "Post Official Solution" : "Your Contribution"}
          </h3>
          <Badge variant="secondary" className={`${isTeacher ? 'bg-primary/10 text-primary' : 'bg-green-500/10 text-green-600'} border-none font-bold`}>
            {isTeacher ? "+20 Educator Points" : "+5 Points for Answering"}
          </Badge>
        </div>
        <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
          <CardContent className="p-6 space-y-4">
            <Textarea 
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder={isTeacher ? "Provide a verified, step-by-step official solution..." : "Break it down step-by-step for the student..."} 
              className="min-h-[150px] resize-none border-none focus-visible:ring-0 text-base font-body bg-secondary/20 rounded-2xl p-4"
            />
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground font-medium max-w-md">
                {isTeacher ? "Your solution will be highlighted as an official expert response." : "Tip: Quality answers often include examples or clear logical steps."}
              </p>
              <Button 
                onClick={handlePostAnswer}
                disabled={isSubmitting || !newAnswer.trim()}
                className="rounded-2xl px-10 h-12 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 font-bold"
              >
                {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : isTeacher ? "Publish Official Solution" : "Submit Answer"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
