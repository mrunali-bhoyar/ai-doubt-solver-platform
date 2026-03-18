
"use client";

import { 
  ChevronUp, 
  ChevronDown, 
  Clock, 
  Share2, 
  Loader2,
  MoreVertical,
  Pencil,
  Trash2,
  AlertCircle,
  Gamepad2,
  Zap,
  Timer
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useFirestore, useDoc, useMemoFirebase, useUser } from "@/firebase";
import { doc, updateDoc, increment, setDoc, serverTimestamp, deleteDoc } from "firebase/firestore";
import { AIAnswerSection } from "./AIAnswerSection";
import { AnswerList } from "./AnswerList";
import { EditQuestionDialog } from "./EditQuestionDialog";
import { QuizMode } from "./QuizMode";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError, type SecurityRuleContext } from "@/firebase/errors";
import Image from "next/image";

export function QuestionDetail({ id }: { id: string }) {
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const questionRef = useMemoFirebase(() => doc(db, 'questions', id), [db, id]);
  const { data: question, isLoading } = useDoc(questionRef);

  useEffect(() => {
    if (id && db) {
      const qRef = doc(db, 'questions', id);
      updateDoc(qRef, { viewCount: increment(1) })
        .catch(() => {}); // Views are passive, ignore errors
    }
  }, [id, db]);

  const handleVote = async (type: 'upvote' | 'downvote') => {
    if (!user) {
      toast({ title: "Auth Required", description: "Sign in to vote." });
      return;
    }

    const voteId = `${user.uid}_${id}_Question`;
    const voteRef = doc(db, 'votes', voteId);
    const voteData = {
      userId: user.uid,
      entityId: id,
      entityType: 'Question',
      voteType: type,
      createdAt: serverTimestamp()
    };

    setDoc(voteRef, voteData)
      .then(() => {
        const updateData = { [type === 'upvote' ? 'upvoteCount' : 'downvoteCount']: increment(1) };
        updateDoc(questionRef, updateData)
          .catch(async (err) => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: questionRef.path,
              operation: 'update',
              requestResourceData: updateData
            } satisfies SecurityRuleContext));
          });

        if (question && question.userId !== user.uid) {
          const userUpdate = { points: increment(10) };
          updateDoc(doc(db, 'users', question.userId), userUpdate)
            .catch(async (e) => {
              errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: `users/${question.userId}`,
                operation: 'update',
                requestResourceData: userUpdate
              } satisfies SecurityRuleContext));
            });
        }

        toast({ title: "Vote Recorded!", description: `Successfully added your ${type}.` });
      })
      .catch(async (e: any) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `votes/${voteId}`,
          operation: 'write',
          requestResourceData: voteData
        } satisfies SecurityRuleContext));
        toast({ variant: "destructive", title: "Already Voted", description: "You can only vote once per question." });
      });
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this question? This cannot be undone.")) return;
    
    setIsDeleting(true);
    deleteDoc(questionRef)
      .then(() => {
        toast({ title: "Question Deleted", description: "Your doubt has been removed." });
        router.push('/');
      })
      .catch(async (error) => {
        setIsDeleting(false);
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: questionRef.path,
          operation: 'delete'
        } satisfies SecurityRuleContext));
      });
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Link Copied!",
      description: "Doubt URL has been copied to your clipboard.",
    });
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'easy': return 'bg-green-500/10 text-green-600 border-green-200';
      case 'medium': return 'bg-amber-500/10 text-amber-600 border-amber-200';
      case 'hard': return 'bg-indigo-500/10 text-indigo-600 border-indigo-200';
      default: return 'bg-slate-500/10 text-slate-600';
    }
  };

  if (isLoading || isDeleting) return <div className="flex justify-center p-20"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>;
  if (!question) return <div className="text-center p-20 text-muted-foreground">Question not found.</div>;

  const isOwner = user?.uid === question.userId;

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm overflow-hidden rounded-3xl bg-white">
        <CardHeader className="p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                <AvatarImage src={question.author?.avatar || ''} />
                <AvatarFallback>{question.author?.name?.[0] || 'U'}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-bold">{question.author?.name || 'Anonymous'}</p>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                  <Clock className="h-3.5 w-3.5" />
                  Asked {question.createdAt?.toDate?.() ? question.createdAt.toDate().toLocaleDateString() : 'Recently'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsQuizOpen(true)}
                className="rounded-full h-10 px-4 border-accent text-accent hover:bg-accent hover:text-white font-bold transition-all gap-2"
              >
                <Gamepad2 className="h-4 w-4" />
                Practice Quiz
              </Button>
              <Button size="icon" variant="outline" onClick={handleShare} className="h-10 w-10 rounded-full border-border hover:bg-secondary">
                <Share2 className="h-4 w-4" />
              </Button>
              {isOwner && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full">
                      <MoreVertical className="h-5 w-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="rounded-xl">
                    <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)} className="flex gap-2 cursor-pointer">
                      <Pencil className="h-4 w-4" /> Edit Question
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleDelete} className="flex gap-2 text-destructive cursor-pointer">
                      <Trash2 className="h-4 w-4" /> Delete Question
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-headline font-bold leading-tight mb-6">
            {question.title}
          </h1>

          <div className="flex flex-wrap gap-2 mb-2">
             <Badge variant="secondary" className="bg-primary/5 text-primary border-none px-4 py-1.5 rounded-xl font-bold uppercase tracking-widest text-[10px]">
               {question.categoryId}
             </Badge>
             {question.difficulty && (
               <Badge variant="outline" className={`rounded-xl px-4 py-1.5 text-[10px] uppercase font-black tracking-tight flex gap-1.5 items-center ${getDifficultyColor(question.difficulty)}`}>
                 <Zap className="h-3.5 w-3.5 fill-current" />
                 Difficulty: {question.difficulty}
               </Badge>
             )}
             {question.estimatedSolveTime && (
               <Badge variant="outline" className="rounded-xl px-4 py-1.5 text-[10px] uppercase font-black tracking-tight flex gap-1.5 items-center bg-blue-50 text-blue-600 border-blue-200">
                 <Timer className="h-3.5 w-3.5" />
                 Solve Time: ~{question.estimatedSolveTime}m
               </Badge>
             )}
             {question.tagIds?.map((tag: string) => (
               <span key={tag} className="text-sm font-bold text-accent bg-accent/5 px-3 py-1 rounded-xl">
                 {tag}
               </span>
             ))}
          </div>
        </CardHeader>

        <CardContent className="p-8 pt-0">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex md:flex-col items-center gap-3 pt-2">
              <Button 
                variant="outline" 
                onClick={() => handleVote('upvote')}
                className="h-14 w-14 rounded-2xl flex flex-col gap-0 p-0 hover:bg-primary/5 hover:border-primary/30 transition-all border-2 group"
              >
                <ChevronUp className="h-8 w-8 text-muted-foreground group-hover:text-primary" />
              </Button>
              <div className="bg-secondary/30 w-14 py-2 rounded-xl text-center">
                <span className="text-xl font-bold">{(question.upvoteCount || 0) - (question.downvoteCount || 0)}</span>
              </div>
              <Button 
                variant="outline" 
                onClick={() => handleVote('downvote')}
                className="h-14 w-14 rounded-2xl flex flex-col gap-0 p-0 hover:bg-destructive/5 hover:border-destructive/30 transition-all border-2 group"
              >
                <ChevronDown className="h-8 w-8 text-muted-foreground group-hover:text-destructive" />
              </Button>
            </div>
            
            <div className="flex-1 space-y-8">
              <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed text-base">
                {question.description.split('\n').map((para: string, i: number) => (
                  <p key={i} className="mb-4">{para}</p>
                ))}
              </div>

              {question.imageURLs && question.imageURLs.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {question.imageURLs.map((url: string, index: number) => (
                    <div key={index} className="relative aspect-video rounded-2xl overflow-hidden border shadow-sm group cursor-pointer hover:shadow-md transition-shadow">
                      <Image 
                        src={url} 
                        alt={`Question attachment ${index + 1}`} 
                        fill 
                        className="object-contain bg-secondary/10"
                        data-ai-hint="question diagram"
                      />
                    </div>
                  ))}
                </div>
              )}

              <AIAnswerSection 
                questionId={id} 
                questionText={question.description} 
                questionOwnerId={question.userId}
                subject={question.categoryId}
                questionImage={question.imageURLs?.[0]}
              />

              <div className="pt-12 space-y-6">
                <h2 className="text-2xl font-headline font-bold">Community Solutions</h2>
                <AnswerList questionId={id} questionOwnerId={question.userId} />
              </div>
              
            </div>
          </div>
        </CardContent>
      </Card>

      <EditQuestionDialog 
        question={question} 
        open={isEditDialogOpen} 
        onOpenChange={setIsEditDialogOpen} 
      />

      <QuizMode 
        questionTitle={question.title}
        questionDescription={question.description}
        subject={question.categoryId}
        open={isQuizOpen}
        onOpenChange={setIsQuizOpen}
      />

      <div className="flex items-center gap-3 p-4 bg-accent/5 border border-accent/10 rounded-2xl text-accent">
        <AlertCircle className="h-5 w-5 flex-shrink-0" />
        <p className="text-sm font-bold">
          TIP: Answers with code snippets get 20% more upvotes on average!
        </p>
      </div>
    </div>
  );
}
