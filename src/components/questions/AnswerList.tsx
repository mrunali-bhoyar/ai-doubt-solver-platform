"use client";

import { 
  ChevronUp, 
  ChevronDown, 
  CheckCircle2, 
  Loader2,
  MessageSquare,
  Send
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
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

  const { data: comments, isLoading } = useCollection(commentsQuery);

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
      .then(() => {
        setComment("");
      })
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
      toast({ title: "Auth Required", description: "Please sign in to post answers." });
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
      author: {
        name: user.displayName,
        avatar: user.photoURL,
      }
    };

    addDoc(collection(db, 'answers'), answerData)
      .then(async () => {
        updateDoc(doc(db, 'users', user.uid), { points: increment(5) }).catch(() => {});
        updateDoc(doc(db, 'questions', questionId), { answerCount: increment(1) }).catch(() => {});

        if (user.uid !== questionOwnerId) {
          const notificationData = {
            userId: questionOwnerId,
            type: 'answerPosted',
            sourceEntityId: questionId,
            sourceEntityType: 'Question',
            message: `${user.displayName} answered your question.`,
            isRead: false,
            createdAt: serverTimestamp()
          };
          addDoc(collection(db, 'users', questionOwnerId, 'notifications'), notificationData)
            .catch(async () => {
              errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: `users/${questionOwnerId}/notifications`,
                operation: 'create',
                requestResourceData: notificationData
              }));
            });
        }

        setNewAnswer("");
        toast({ title: "Answer Posted!", description: "You earned +5 points!" });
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

  const handleVote = async (answer: any, type: 'upvote' | 'downvote') => {
    if (!user) {
      toast({ title: "Auth Required", description: "Sign in to vote." });
      return;
    }

    const voteId = `${user.uid}_${answer.id}_Answer`;
    const voteRef = doc(db, 'votes', voteId);
    const voteData = {
      userId: user.uid,
      entityId: answer.id,
      entityType: 'Answer',
      voteType: type,
      createdAt: serverTimestamp()
    };

    setDoc(voteRef, voteData)
      .then(() => {
        updateDoc(doc(db, 'answers', answer.id), {
          [type === 'upvote' ? 'upvoteCount' : 'downvoteCount']: increment(1)
        }).catch(() => {});

        if (type === 'upvote' && answer.userId !== user.uid) {
          updateDoc(doc(db, 'users', answer.userId), { points: increment(10) }).catch(() => {});
        }

        toast({ title: "Vote Recorded!", description: `Successfully added your ${type}.` });
      })
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `votes/${voteId}`,
          operation: 'write',
          requestResourceData: voteData
        }));
      });
  };

  const markBestAnswer = async (answer: any) => {
    if (user?.uid !== questionOwnerId) return;
    
    updateDoc(doc(db, 'answers', answer.id), { isBestAnswer: true }).catch(() => {});
    updateDoc(doc(db, 'questions', questionId), { isSolved: true, bestAnswerId: answer.id }).catch(() => {});

    if (answer.userId !== 'ai-agent') {
      updateDoc(doc(db, 'users', answer.userId), { points: increment(15) }).catch(() => {});

      const notificationData = {
        userId: answer.userId,
        type: 'bestAnswerMarked',
        sourceEntityId: questionId,
        sourceEntityType: 'Question',
        message: `Your answer was marked as the Best Answer! You earned +15 points!`,
        isRead: false,
        createdAt: serverTimestamp()
      };
      
      addDoc(collection(db, 'users', answer.userId, 'notifications'), notificationData)
        .catch(async () => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `users/${answer.userId}/notifications`,
            operation: 'create',
            requestResourceData: notificationData
          }));
        });
    }

    toast({ title: "Best Answer Selected!", description: "The community appreciates your help." });
  };

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary h-8 w-8" /></div>;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {answers && answers.length > 0 ? answers.map((answer) => (
          <Card key={answer.id} className={`border-none shadow-sm relative overflow-hidden transition-all ${answer.isBestAnswer ? 'ring-2 ring-green-500 bg-green-50/30' : 'bg-white'}`}>
            {answer.isBestAnswer && (
              <div className="absolute top-0 right-0 bg-green-500 text-white px-4 py-1.5 rounded-bl-2xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-lg">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Best Answer
              </div>
            )}
            <CardContent className="p-6">
              <div className="flex gap-6">
                <div className="flex flex-col items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={() => handleVote(answer, 'upvote')} className="h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-colors">
                    <ChevronUp className="h-6 w-6" />
                  </Button>
                  <span className="text-lg font-bold font-headline">{(answer.upvoteCount || 0) - (answer.downvoteCount || 0)}</span>
                  <Button variant="ghost" size="icon" onClick={() => handleVote(answer, 'downvote')} className="h-10 w-10 rounded-xl hover:bg-destructive/10 hover:text-destructive transition-colors">
                    <ChevronDown className="h-6 w-6" />
                  </Button>
                </div>
                
                <div className="flex-1 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                        <AvatarImage src={answer.author?.avatar || ''} />
                        <AvatarFallback className="bg-secondary text-secondary-foreground font-bold">{answer.author?.name?.[0] || 'U'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-bold leading-none mb-1">{answer.author?.name || 'Anonymous Solver'}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                            {answer.createdAt?.toDate ? answer.createdAt.toDate().toLocaleDateString() : 'Recently'}
                          </span>
                          {answer.isAIGenerated && (
                            <Badge variant="secondary" className="text-[9px] h-4 uppercase font-bold tracking-tighter bg-primary/10 text-primary border-none">
                              AI GENERATED
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    {user?.uid === questionOwnerId && !answer.isBestAnswer && (
                      <Button variant="outline" size="sm" onClick={() => markBestAnswer(answer)} className="rounded-full text-[10px] font-bold h-8 border-green-500/50 text-green-600 hover:bg-green-500 hover:text-white transition-all shadow-sm">
                        Mark as Best
                      </Button>
                    )}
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
        )) : (
          <div className="text-center py-12 bg-secondary/10 rounded-[2rem] border-2 border-dashed border-border">
            <p className="text-muted-foreground text-sm font-medium">No answers yet. Be the first to help!</p>
          </div>
        )}
      </div>

      <div className="space-y-4 pt-6 border-t border-border/50">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-headline font-bold">Your Contribution</h3>
          <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-none font-bold">
            +5 Points for Answering
          </Badge>
        </div>
        <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
          <CardContent className="p-6 space-y-4">
            <Textarea 
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Break it down step-by-step for the student..." 
              className="min-h-[150px] resize-none border-none focus-visible:ring-0 text-base font-body bg-secondary/20 rounded-2xl p-4 transition-all focus:bg-secondary/30"
            />
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground font-medium max-w-md">
                Tip: Quality answers often include examples or clear logical steps to reach the solution.
              </p>
              <Button 
                onClick={handlePostAnswer}
                disabled={isSubmitting || !newAnswer.trim()}
                className="rounded-2xl px-10 h-12 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 font-bold transition-transform active:scale-95"
              >
                {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : "Submit Answer"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
