"use client";

import { 
  ChevronUp, 
  ChevronDown, 
  CheckCircle2, 
  MessageCircle, 
  Award,
  MoreVertical,
  Loader2
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, where, orderBy, addDoc, serverTimestamp, doc, updateDoc, increment } from "firebase/firestore";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface AnswerListProps {
  questionId: string;
  questionOwnerId: string;
}

export function AnswerList({ questionId, questionOwnerId }: AnswerListProps) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [newAnswer, setNewAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const answersQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'answers'),
      where('questionId', '==', questionId),
      orderBy('createdAt', 'desc')
    );
  }, [db, questionId]);

  const { data: answers, isLoading } = useCollection(answersQuery);

  const handlePostAnswer = async () => {
    if (!user) {
      toast({ title: "Auth Required", description: "Please sign in to post answers." });
      return;
    }
    if (!newAnswer.trim()) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'answers'), {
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
      });

      // Update user points (+5 for answering)
      await updateDoc(doc(db, 'users', user.uid), {
        points: increment(5)
      });

      // Notify question owner
      if (user.uid !== questionOwnerId) {
        await addDoc(collection(db, 'users', questionOwnerId, 'notifications'), {
          userId: questionOwnerId,
          type: 'answerPosted',
          sourceEntityId: questionId,
          sourceEntityType: 'Question',
          message: `${user.displayName} answered your question.`,
          isRead: false,
          createdAt: serverTimestamp()
        });
      }

      setNewAnswer("");
      toast({ title: "Answer Posted!", description: "You earned +5 points!" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const markBestAnswer = async (answerId: string) => {
    if (user?.uid !== questionOwnerId) return;
    
    try {
      // 1. Mark existing best answer as false
      // (This should be a transaction in production, but simplified for MVP)
      
      // 2. Set this answer as best
      await updateDoc(doc(db, 'answers', answerId), {
        isBestAnswer: true
      });
      
      // 3. Update question to store best answer ID
      await updateDoc(doc(db, 'questions', questionId), {
        isSolved: true,
        bestAnswerId: answerId
      });

      toast({ title: "Best Answer Selected!", description: "The community appreciates your help." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {answers && answers.map((answer) => (
          <Card key={answer.id} className={`border-none shadow-sm relative overflow-hidden ${answer.isBestAnswer ? 'ring-2 ring-green-500/20' : ''}`}>
            {answer.isBestAnswer && (
              <div className="absolute top-0 right-0 bg-green-500 text-white px-3 py-1 rounded-bl-xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Best Answer
              </div>
            )}
            <CardContent className="p-6">
              <div className="flex gap-4">
                <div className="flex flex-col items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                    <ChevronUp className="h-6 w-6" />
                  </Button>
                  <span className="text-sm font-bold">{answer.upvoteCount - answer.downvoteCount}</span>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                    <ChevronDown className="h-6 w-6" />
                  </Button>
                </div>
                
                <div className="flex-1 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8 border border-border">
                        <AvatarImage src={answer.author?.avatar || ''} />
                        <AvatarFallback>{answer.author?.name?.[0] || 'U'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-bold">{answer.author?.name || 'Anonymous'}</p>
                        {answer.isAIGenerated && (
                          <Badge variant="secondary" className="text-[9px] h-4 uppercase font-bold tracking-tighter bg-primary/10 text-primary">
                            AI GENERATED
                          </Badge>
                        )}
                      </div>
                    </div>
                    {user?.uid === questionOwnerId && !answer.isBestAnswer && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => markBestAnswer(answer.id)}
                        className="rounded-full text-[10px] font-bold h-7"
                      >
                        Mark as Best
                      </Button>
                    )}
                  </div>

                  <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {answer.content}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4 pt-4 border-t border-border">
        <h3 className="text-lg font-headline font-bold">Your Contribution</h3>
        <Card className="border-none shadow-sm">
          <CardContent className="p-4 space-y-4">
            <Textarea 
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Provide a detailed, helpful answer to earn +5 points..." 
              className="min-h-[120px] resize-none border-none focus-visible:ring-0 text-sm font-body bg-secondary/20 rounded-xl"
            />
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-muted-foreground">
                Follow our community guidelines for helpful answers.
              </p>
              <Button 
                onClick={handlePostAnswer}
                disabled={isSubmitting || !newAnswer.trim()}
                className="rounded-full px-8 bg-primary hover:bg-primary/90"
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Post Answer"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
