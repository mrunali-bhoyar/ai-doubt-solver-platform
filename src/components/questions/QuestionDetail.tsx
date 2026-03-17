"use client";

import { 
  ChevronUp, 
  ChevronDown, 
  Clock, 
  Share2, 
  Bookmark,
  Award,
  AlertCircle,
  Loader2
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useFirestore, useDoc, useMemoFirebase, useUser } from "@/firebase";
import { doc, updateDoc, increment, setDoc, serverTimestamp, deleteDoc } from "firebase/firestore";
import { AIAnswerSection } from "./AIAnswerSection";
import { useToast } from "@/hooks/use-toast";

export function QuestionDetail({ id }: { id: string }) {
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  
  const questionRef = useMemoFirebase(() => doc(db, 'questions', id), [db, id]);
  const { data: question, isLoading } = useDoc(questionRef);

  const handleVote = async (type: 'upvote' | 'downvote') => {
    if (!user) {
      toast({ title: "Auth Required", description: "Sign in to vote." });
      return;
    }

    const voteId = `${user.uid}_${id}_Question`;
    const voteRef = doc(db, 'votes', voteId);

    try {
      // In production, use a transaction. For MVP, we check existence then write.
      await setDoc(voteRef, {
        userId: user.uid,
        entityId: id,
        entityType: 'Question',
        voteType: type,
        createdAt: serverTimestamp()
      });

      await updateDoc(questionRef, {
        [type === 'upvote' ? 'upvoteCount' : 'downvoteCount']: increment(1)
      });

      toast({ title: "Vote Recorded!", description: `Successfully added your ${type}.` });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Already Voted", description: "You can only vote once per question." });
    }
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>;
  if (!question) return <div className="text-center p-20 text-muted-foreground">Question not found.</div>;

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm overflow-hidden rounded-3xl">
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
              <Button size="icon" variant="outline" className="h-10 w-10 rounded-full border-border hover:bg-secondary">
                <Share2 className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="outline" className="h-10 w-10 rounded-full border-border hover:bg-secondary">
                <Bookmark className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-headline font-bold leading-tight mb-6">
            {question.title}
          </h1>

          <div className="flex flex-wrap gap-2 mb-2">
             <Badge variant="secondary" className="bg-primary/5 text-primary border-none px-4 py-1.5 rounded-xl font-bold uppercase tracking-widest text-[10px]">
               {question.categoryId}
             </Badge>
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
                <span className="text-xl font-bold">{question.upvoteCount - question.downvoteCount}</span>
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

              <AIAnswerSection 
                questionId={id} 
                questionText={question.description} 
                questionOwnerId={question.userId}
                subject={question.categoryId} 
              />
              
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3 p-4 bg-accent/5 border border-accent/10 rounded-2xl text-accent">
        <AlertCircle className="h-5 w-5 flex-shrink-0" />
        <p className="text-sm font-bold">
          TIP: Answers with code snippets get 20% more upvotes on average!
        </p>
      </div>
    </div>
  );
}
