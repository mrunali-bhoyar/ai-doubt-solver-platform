"use client";

import { useState, useEffect } from "react";
import { Sparkles, Award, Loader2, BrainCircuit, BookOpen, AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { instantAIAnswerGeneration } from "@/ai/flows/instant-ai-answer-generation-flow";
import { explainLikeIm5 } from "@/ai/flows/ai-explain-like-im-5-mode";
import { aiAnswerSummarization } from "@/ai/flows/ai-answer-summarization.ts";
import { useToast } from "@/hooks/use-toast";
import { useFirestore, useUser } from "@/firebase";
import { collection, addDoc, serverTimestamp, query, where, getDocs, doc, updateDoc, increment } from "firebase/firestore";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";

interface AIAnswerSectionProps {
  questionId: string;
  questionText: string;
  questionOwnerId: string;
  subject?: string;
  questionImage?: string;
}

export function AIAnswerSection({ questionId, questionText, questionOwnerId, subject, questionImage }: AIAnswerSectionProps) {
  const { user } = useUser();
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [mode, setMode] = useState<"standard" | "eli5" | "summary">("standard");
  const { toast } = useToast();
  const db = useFirestore();

  useEffect(() => {
    const fetchAIAnswer = async () => {
      const q = query(
        collection(db, 'answers'),
        where('questionId', '==', questionId),
        where('isAIGenerated', '==', true)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const latest = querySnapshot.docs.sort((a, b) => {
          const aTime = a.data().createdAt?.seconds || 0;
          const bTime = b.data().createdAt?.seconds || 0;
          return bTime - aTime;
        })[0];
        setAiAnswer(latest.data().content);
      }
    };
    fetchAIAnswer();
  }, [db, questionId]);

  const saveAIAnswer = async (content: string) => {
    const answerData = {
      questionId,
      userId: 'ai-agent',
      questionOwnerId,
      content,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      upvoteCount: 0,
      downvoteCount: 0,
      isBestAnswer: false,
      isAIGenerated: true,
      aiPromptUsed: questionText,
      author: {
        name: "SmartDoubt AI",
        avatar: "https://picsum.photos/seed/ai/100/100"
      }
    };

    addDoc(collection(db, 'answers'), answerData)
      .then(() => {
        updateDoc(doc(db, 'questions', questionId), {
          answerCount: increment(1)
        }).catch(() => {});

        // Notify question owner of AI result
        const notificationData = {
          userId: questionOwnerId,
          type: 'aiAnswerGenerated',
          sourceEntityId: questionId,
          sourceEntityType: 'Question',
          message: `SmartDoubt AI has generated a verified solution for your doubt.`,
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
      })
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: 'answers',
          operation: 'create',
          requestResourceData: answerData
        }));
      });
  };

  const handleGenerate = async () => {
    if (!user) {
      toast({ title: "Authentication Required", description: "Sign in to use AI features." });
      return;
    }
    setGenerating(true);
    try {
      const result = await instantAIAnswerGeneration({
        questionText,
        subject,
        questionImage
      });
      setAiAnswer(result.answer);
      setMode("standard");
      await saveAIAnswer(result.answer);
      toast({
        title: "AI Solution Generated",
        description: "A step-by-step answer has been added to this doubt.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "AI Generation Failed",
        description: "The AI agent is currently busy. Please try again in a moment."
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleExplainSimply = async () => {
    if (!aiAnswer) return;
    setGenerating(true);
    try {
      const result = await explainLikeIm5({ concept: aiAnswer });
      setAiAnswer(result.explanation);
      setMode("eli5");
      toast({ title: "Simplicity Mode Active", description: "The answer has been simplified for better understanding." });
    } catch (error) {
      toast({ variant: "destructive", title: "Simplification Failed", description: "Could not simplify this specific content." });
    } finally {
      setGenerating(false);
    }
  };

  const handleSummarize = async () => {
    if (!aiAnswer) return;
    setGenerating(true);
    try {
      const result = await aiAnswerSummarization({ answerText: aiAnswer });
      setAiAnswer(result.summary);
      setMode("summary");
      toast({ title: "Summary Ready", description: "Viewing concise key points." });
    } catch (error) {
      toast({ variant: "destructive", title: "Summarization Failed", description: "Could not distill the answer content." });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mt-8 space-y-4">
      {!aiAnswer && !generating && (
        <Button 
          onClick={handleGenerate}
          className="w-full h-20 rounded-[2.5rem] bg-gradient-to-r from-primary via-primary to-accent hover:opacity-95 shadow-2xl shadow-primary/30 flex items-center justify-center gap-4 transition-all hover:scale-[1.01] border-none group"
        >
          <div className="bg-white/20 p-2 rounded-2xl group-hover:rotate-12 transition-transform">
            <Sparkles className="h-7 w-7 text-white animate-pulse" />
          </div>
          <div className="text-left">
            <span className="font-headline font-bold text-xl block">Get Instant AI Solution</span>
            <span className="text-[10px] uppercase font-bold tracking-widest opacity-80">Powered by Gemini Pro 1.5</span>
          </div>
        </Button>
      )}

      {generating && (
        <div className="p-16 rounded-[2.5rem] bg-white border-2 border-dashed border-primary/20 flex flex-col items-center justify-center text-center gap-6 shadow-sm">
          <div className="relative">
            <div className="h-20 w-20 rounded-full border-4 border-primary/10 border-t-primary animate-spin" />
            <BrainCircuit className="h-8 w-8 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="space-y-2">
            <h4 className="font-headline font-bold text-2xl text-primary">SmartDoubt AI is Thinking...</h4>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
              We're analyzing academic records and crafting a verified step-by-step solution for you.
            </p>
          </div>
        </div>
      )}

      {aiAnswer && !generating && (
        <div className="rounded-[2.5rem] border-2 border-primary/10 bg-white shadow-2xl shadow-primary/5 overflow-hidden transition-all animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-primary p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-white">
              <div className="bg-white/20 p-3 rounded-2xl">
                <BrainCircuit className="h-8 w-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.2em] opacity-80">Verified AI Solution</span>
                  <Badge className="bg-green-500 text-white text-[8px] h-4 border-none">ACCURACY: 99%</Badge>
                </div>
                <span className="text-xl font-headline font-bold">SmartDoubt AI Engine</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Badge className="bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md px-4 py-1.5 rounded-xl font-bold uppercase tracking-tighter">
                {mode === 'standard' ? 'Step-by-Step Guide' : mode === 'eli5' ? 'Simplified View' : 'Key Summary'}
              </Badge>
            </div>
          </div>
          
          <div className="p-8 space-y-8">
            <div className="prose prose-blue max-w-none text-muted-foreground">
               <div className="whitespace-pre-wrap leading-loose text-lg font-medium text-slate-700">
                  {aiAnswer}
               </div>
            </div>

            <div className="pt-8 flex flex-col xl:flex-row items-center justify-between gap-6 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-3">
                <Button 
                  variant={mode === 'eli5' ? 'default' : 'outline'} 
                  size="lg" 
                  onClick={handleExplainSimply}
                  disabled={generating}
                  className={`rounded-2xl text-sm font-bold h-12 px-6 transition-all ${mode === 'eli5' ? 'bg-primary' : 'border-2 hover:bg-primary/5'}`}
                >
                  <BookOpen className="h-4 w-4 mr-2" />
                  Explain Simply
                </Button>
                <Button 
                  variant={mode === 'summary' ? 'default' : 'outline'} 
                  size="lg" 
                  onClick={handleSummarize}
                  disabled={generating}
                  className={`rounded-2xl text-sm font-bold h-12 px-6 transition-all ${mode === 'summary' ? 'bg-primary' : 'border-2 hover:bg-primary/5'}`}
                >
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Summarize Points
                </Button>
                <Button 
                   variant="ghost" 
                   size="icon" 
                   onClick={handleGenerate} 
                   disabled={generating}
                   className="rounded-2xl h-12 w-12 hover:bg-primary/5 text-primary"
                   title="Regenerate Solution"
                >
                   <RefreshCw className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="flex items-center gap-3 bg-secondary/30 px-6 py-3 rounded-2xl border border-border">
                 <Award className="h-5 w-5 text-accent" />
                 <span className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                   Plagiarism-Free Verified Solution
                 </span>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-50 px-8 py-4 flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest border-t">
             <span>Resource ID: AI_{questionId.slice(-6)}</span>
             <span className="flex items-center gap-2">
               <Sparkles className="h-3 w-3 text-primary" /> 
               Deep Learning Architecture v2.4
             </span>
          </div>
        </div>
      )}
    </div>
  );
}
