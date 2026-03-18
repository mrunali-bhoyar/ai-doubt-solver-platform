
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
  Award,
  MessageCircle,
  ShieldAlert,
  Languages,
  Copy,
  Share2,
  Check,
  AlertTriangle,
  TrendingUp,
  Star
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useFirestore, useUser, useCollection, useMemoFirebase, useDoc } from "@/firebase";
import { collection, query, where, orderBy, addDoc, serverTimestamp, doc, updateDoc, increment, setDoc, getDoc } from "firebase/firestore";
import { useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError, type SecurityRuleContext } from "@/firebase/errors";
import { moderateContent } from "@/ai/flows/content-moderation-flow";
import { translateContent } from "@/ai/flows/translate-content-flow";
import { checkPlagiarism } from "@/ai/flows/check-plagiarism-flow";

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
    if (!comment.trim() || isSubmitting) return;

    setIsSubmitting(true);
    
    try {
      const moderation = await moderateContent({ text: comment, contentType: 'answer' });
      if (!moderation.isSafe) {
        toast({ variant: "destructive", title: "Blocked", description: moderation.reason || "Your comment was flagged by AI." });
        setIsSubmitting(false);
        return;
      }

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

      setComment("");
      addDoc(collection(db, 'comments'), commentData)
        .catch(async (e) => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: 'comments',
            operation: 'create',
            requestResourceData: commentData
          } satisfies SecurityRuleContext));
        })
        .finally(() => setIsSubmitting(false));
    } catch (e) {
      setIsSubmitting(false);
    }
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
          {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
        </Button>
      </div>
    </div>
  );
}

export function AnswerList({ questionId, questionOwnerId }: AnswerListProps) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profileData } = useDoc(userDocRef);
  const isTeacher = profileData?.role === 'teacher';

  const [newAnswer, setNewAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [isTranslating, setIsTranslating] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const answersQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'answers'),
      where('questionId', '==', questionId)
    );
  }, [db, questionId]);

  const { data: rawAnswers, isLoading } = useCollection(answersQuery);

  const toggleComments = (answerId: string) => {
    setShowComments(prev => ({
      ...prev,
      [answerId]: !prev[answerId]
    }));
  };

  // --- SMART RANKING LOGIC ---
  const calculateSmartScore = (answer: any) => {
    let score = (answer.upvoteCount || 0) - (answer.downvoteCount || 0);
    
    if (answer.isBestAnswer) score += 100; // Asker's validation
    if (answer.isOfficial) score += 50;    // Teacher verification
    if (answer.isAIGenerated) score += 25; // AI Confidence
    if (answer.plagiarismScore !== undefined && answer.plagiarismScore < 10) score += 10; // Uniqueness bonus
    
    return score;
  };

  const sortedAnswers = useMemo(() => {
    if (!rawAnswers) return [];
    return [...rawAnswers].sort((a, b) => calculateSmartScore(b) - calculateSmartScore(a));
  }, [rawAnswers]);

  const handleMarkAsBest = async (answerId: string) => {
    if (user?.uid !== questionOwnerId) return;

    try {
      // 1. Unmark previous best if any
      const previousBest = sortedAnswers.find(a => a.isBestAnswer);
      if (previousBest) {
        updateDoc(doc(db, 'answers', previousBest.id), { isBestAnswer: false })
          .catch(async (e) => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: `answers/${previousBest.id}`,
              operation: 'update',
              requestResourceData: { isBestAnswer: false }
            } satisfies SecurityRuleContext));
          });
      }

      // 2. Mark new best
      const answerUpdate = { isBestAnswer: true };
      const questionUpdate = { isSolved: true };

      updateDoc(doc(db, 'answers', answerId), answerUpdate)
        .then(() => {
          updateDoc(doc(db, 'questions', questionId), questionUpdate)
            .catch(async (err) => {
              errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: `questions/${questionId}`,
                operation: 'update',
                requestResourceData: questionUpdate
              } satisfies SecurityRuleContext));
            });
          toast({ title: "Marked as Best!", description: "The community now knows this is the most helpful solution." });
        })
        .catch(async (err) => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `answers/${answerId}`,
            operation: 'update',
            requestResourceData: answerUpdate
          } satisfies SecurityRuleContext));
        });
      
    } catch (error: any) {
      toast({ variant: "destructive", title: "Action Failed", description: error.message });
    }
  };

  const handleVote = async (answerId: string, type: 'upvote' | 'downvote') => {
    if (!user) {
      toast({ title: "Auth Required" });
      return;
    }

    const voteId = `${user.uid}_${answerId}_Answer`;
    const voteRef = doc(db, 'votes', voteId);
    const voteData = {
      userId: user.uid,
      entityId: answerId,
      entityType: 'Answer',
      voteType: type,
      createdAt: serverTimestamp()
    };
    
    setDoc(voteRef, voteData)
      .then(() => {
        const updateData = { [type === 'upvote' ? 'upvoteCount' : 'downvoteCount']: increment(1) };
        updateDoc(doc(db, 'answers', answerId), updateData)
          .catch(async (e) => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: `answers/${answerId}`,
              operation: 'update',
              requestResourceData: updateData
            } satisfies SecurityRuleContext));
          });
      })
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `votes/${voteId}`,
          operation: 'write',
          requestResourceData: voteData
        } satisfies SecurityRuleContext));
        toast({ variant: "destructive", title: "Vote Failed" });
      });
  };

  const handleCopyAnswer = (answer: any) => {
    navigator.clipboard.writeText(answer.content);
    setCopiedId(answer.id);
    toast({ title: "Copied!", description: "Answer content copied to clipboard." });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShareAnswer = (answerId: string) => {
    const url = `${window.location.origin}/questions/${questionId}#answer-${answerId}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link Copied!", description: "Link to this specific answer is now in your clipboard." });
  };

  const handleTranslateAnswer = async (answerId: string, text: string, lang: "hindi" | "marathi") => {
    setIsTranslating(prev => ({ ...prev, [answerId]: true }));
    try {
      const result = await translateContent({ text, targetLanguage: lang });
      setTranslations(prev => ({ ...prev, [answerId]: result.translatedText }));
      toast({ title: "Translated Answer", description: `Viewing response in ${lang.charAt(0).toUpperCase() + lang.slice(1)}.` });
    } catch (error) {
      toast({ variant: "destructive", title: "Translation Failed" });
    } finally {
      setIsTranslating(prev => ({ ...prev, [answerId]: false }));
    }
  };

  const startPrivateChat = async (targetUserId: string) => {
    if (!user) {
      toast({ title: "Auth Required", description: "Sign in to message." });
      return;
    }
    if (targetUserId === user.uid) return;

    try {
      const chatId = user.uid < targetUserId ? `${user.uid}_${targetUserId}` : `${targetUserId}_${user.uid}`;
      const chatRef = doc(db, 'chats', chatId);
      const chatSnap = await getDoc(chatRef);

      if (!chatSnap.exists()) {
        const chatData = {
          id: chatId,
          type: 'direct',
          participants: [user.uid, targetUserId],
          updatedAt: serverTimestamp(),
          lastMessage: "Started a study session"
        };
        setDoc(chatRef, chatData)
          .catch(async (err) => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: `chats/${chatId}`,
              operation: 'create',
              requestResourceData: chatData
            } satisfies SecurityRuleContext));
          });
      }
      router.push(`/chat?id=${chatId}`);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Chat failed", description: error.message });
    }
  };

  const handlePostAnswer = async () => {
    if (!user) {
      toast({ title: "Auth Required", description: "Please sign in." });
      return;
    }
    if (!newAnswer.trim() || isSubmitting) return;

    setIsSubmitting(true);

    try {
      const moderation = await moderateContent({ text: newAnswer, contentType: 'answer' });
      if (!moderation.isSafe) {
        toast({ variant: "destructive", title: "Safety Flag", description: moderation.reason || "Your answer violates our academic safety standards." });
        setIsSubmitting(false);
        return;
      }

      const existingAnswersText = (rawAnswers || []).map(a => a.content);
      const plagiarismResult = await checkPlagiarism({ newAnswer, existingAnswers: existingAnswersText });

      if (plagiarismResult.isPlagiarized) {
        toast({ variant: "destructive", title: "Duplicate Content Detected", description: `AI detected ${plagiarismResult.similarityScore}% similarity with an existing answer.` });
        setIsSubmitting(false);
        return;
      }

      const answerData = {
        questionId,
        userId: user.uid,
        questionOwnerId,
        content: newAnswer,
        plagiarismScore: plagiarismResult.similarityScore,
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

      setNewAnswer("");
      addDoc(collection(db, 'answers'), answerData)
        .then(async () => {
          const userUpdate = { points: increment(isTeacher ? 20 : 5) };
          updateDoc(doc(db, 'users', user.uid), userUpdate)
            .catch(async (e) => {
              errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: `users/${user.uid}`,
                operation: 'update',
                requestResourceData: userUpdate
              } satisfies SecurityRuleContext));
            });

          const questionUpdate = { answerCount: increment(1) };
          updateDoc(doc(db, 'questions', questionId), questionUpdate)
            .catch(async (e) => {
              errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: `questions/${questionId}`,
                operation: 'update',
                requestResourceData: questionUpdate
              } satisfies SecurityRuleContext));
            });

          toast({ title: isTeacher ? "Official Solution Published!" : "Answer Posted!" });
        })
        .catch(async (err) => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: 'answers',
            operation: 'create',
            requestResourceData: answerData
          } satisfies SecurityRuleContext));
        })
        .finally(() => setIsSubmitting(false));
    } catch (e) {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary h-8 w-8" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          Smart Sorted Results
        </h3>
        <Badge variant="outline" className="rounded-full bg-secondary/30 border-none text-[9px] font-bold">
          Weighted by Votes & Verifications
        </Badge>
      </div>

      <div className="space-y-4">
        {sortedAnswers.map((answer, index) => (
          <Card key={answer.id} id={`answer-${answer.id}`} className={`border-none shadow-sm relative overflow-hidden transition-all duration-500 ${answer.isBestAnswer ? 'ring-2 ring-green-500 bg-green-50/30' : answer.isOfficial ? 'ring-2 ring-primary bg-primary/5' : 'bg-white'}`}>
            {answer.isBestAnswer && (
              <div className="absolute top-0 right-0 bg-green-500 text-white px-4 py-1.5 rounded-bl-2xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-lg z-10">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Best Answer
              </div>
            )}
            
            {index === 0 && !answer.isBestAnswer && !answer.isOfficial && (
              <div className="absolute top-0 right-0 bg-accent text-white px-4 py-1.5 rounded-bl-2xl text-[9px] font-bold uppercase tracking-widest flex items-center gap-1.5 shadow-md z-10">
                <Star className="h-3 w-3 fill-current" />
                Top Ranked
              </div>
            )}
            
            <CardContent className="p-6">
              <div className="flex gap-6">
                <div className="flex flex-col items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={() => handleVote(answer.id, 'upvote')} className="h-10 w-10 rounded-xl hover:bg-primary/10">
                    <ChevronUp className="h-6 w-6" />
                  </Button>
                  <span className="text-lg font-bold">{(answer.upvoteCount || 0) - (answer.downvoteCount || 0)}</span>
                  <Button variant="ghost" size="icon" onClick={() => handleVote(answer.id, 'downvote')} className="h-10 w-10 rounded-xl hover:bg-destructive/10">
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
                          {answer.author?.role === 'teacher' && <Badge className="bg-primary text-white text-[8px] h-4 border-none">TEACHER</Badge>}
                          {answer.isOfficial && <Badge className="bg-indigo-600 text-white text-[8px] h-4 border-none">OFFICIAL</Badge>}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-tight">
                            {answer.createdAt?.toDate ? answer.createdAt.toDate().toLocaleDateString() : 'Recently'}
                          </span>
                          {answer.plagiarismScore < 10 && (
                            <div className="flex items-center gap-1 text-[8px] font-black uppercase text-green-600 bg-green-50 px-1.5 py-0.5 rounded">
                               <ShieldCheck className="h-2 w-2" />
                               Unique Content
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {user?.uid === questionOwnerId && !answer.isBestAnswer && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleMarkAsBest(answer.id)}
                          className="rounded-full h-8 px-3 text-[10px] font-bold border-green-200 text-green-600 hover:bg-green-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                          Mark as Best
                        </Button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="rounded-full h-8 px-3 text-[10px] font-bold gap-1.5 hover:bg-secondary">
                            <Languages className="h-3.5 w-3.5" />
                            Translate
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setTranslations(prev => ({ ...prev, [answer.id]: "" }))} className="cursor-pointer">Original (English)</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleTranslateAnswer(answer.id, answer.content, "hindi")} className="cursor-pointer">हिंदी (Hindi)</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleTranslateAnswer(answer.id, answer.content, "marathi")} className="cursor-pointer">मराठी (Marathi)</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap leading-relaxed relative">
                    {isTranslating[answer.id] ? (
                      <div className="flex items-center gap-2 py-4">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        <span className="text-xs font-bold uppercase tracking-widest text-primary/50">Translating...</span>
                      </div>
                    ) : (
                      translations[answer.id] || answer.content
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-border/30">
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
                      {user?.uid !== answer.userId && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => startPrivateChat(answer.userId)}
                          className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-primary"
                        >
                          <MessageCircle className="h-3 w-3 mr-1" />
                          Chat with Solver
                        </Button>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleCopyAnswer(answer)} className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-secondary">
                        {copiedId === answer.id ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleShareAnswer(answer.id)} className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-secondary">
                        <Share2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {showComments[answer.id] && <CommentSection answerId={answer.id} />}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4 pt-6 border-t border-border/50">
        <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
               <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Contribute a Solution</Label>
               <div className="flex items-center gap-2 opacity-60">
                  <ShieldAlert className="h-3 w-3" />
                  <span className="text-[8px] font-bold uppercase tracking-tighter">Smart Ranking Score Analysis Active</span>
               </div>
            </div>
            <Textarea 
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Provide a unique, step-by-step solution. Clear explanations earn higher rank!" 
              className="min-h-[120px] resize-none border-none bg-secondary/20 rounded-2xl p-4"
            />
            <div className="flex items-center justify-end">
              <Button 
                onClick={handlePostAnswer}
                disabled={isSubmitting || !newAnswer.trim()}
                className="rounded-2xl px-10 h-12 bg-primary font-bold shadow-lg shadow-primary/20"
              >
                {isSubmitting ? <Loader2 className="animate-spin h-5 w-5" /> : "Submit Answer"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
