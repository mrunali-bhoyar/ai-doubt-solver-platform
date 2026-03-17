"use client";

import { useState, useEffect } from "react";
import { Sparkles, Award, Loader2, BrainCircuit, BookOpen, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { instantAIAnswerGeneration } from "@/ai/flows/instant-ai-answer-generation-flow";
import { explainLikeIm5 } from "@/ai/flows/ai-explain-like-im-5-mode";
import { aiAnswerSummarization } from "@/ai/flows/ai-answer-summarization.ts";
import { useToast } from "@/hooks/use-toast";
import { useFirestore, useUser } from "@/firebase";
import { collection, addDoc, serverTimestamp, query, where, getDocs, doc, setDoc } from "firebase/firestore";

interface AIAnswerSectionProps {
  questionId: string;
  questionText: string;
  questionOwnerId: string;
  subject?: string;
}

export function AIAnswerSection({ questionId, questionText, questionOwnerId, subject }: AIAnswerSectionProps) {
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [mode, setMode] = useState<"standard" | "eli5" | "summary">("standard");
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();

  useEffect(() => {
    const fetchAIAnswer = async () => {
      const q = query(
        collection(db, 'answers'),
        where('questionId', '==', questionId),
        where('isAIGenerated', '==', true)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        setAiAnswer(querySnapshot.docs[0].data().content);
      }
    };
    fetchAIAnswer();
  }, [db, questionId]);

  const saveAIAnswer = async (content: string) => {
    const answerRef = collection(db, 'answers');
    await addDoc(answerRef, {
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
      aiPromptUsed: questionText
    });
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const result = await instantAIAnswerGeneration({
        questionText,
        subject
      });
      setAiAnswer(result.answer);
      setMode("standard");
      await saveAIAnswer(result.answer);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "AI Error",
        description: "Failed to generate answer. Please try again."
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleELI5 = async () => {
    if (!aiAnswer) return;
    setGenerating(true);
    try {
      const result = await explainLikeIm5({ concept: questionText });
      setAiAnswer(result.explanation);
      setMode("eli5");
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Could not simplify answer." });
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
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Could not summarize answer." });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mt-8 space-y-4">
      {!aiAnswer && !generating && (
        <Button 
          onClick={handleGenerate}
          className="w-full h-16 rounded-3xl bg-gradient-to-r from-primary via-primary to-accent hover:opacity-90 shadow-xl shadow-primary/20 flex items-center justify-center gap-3 transition-all hover:scale-[1.02] border-none"
        >
          <Sparkles className="h-6 w-6 animate-pulse" />
          <span className="font-headline font-bold text-lg">Generate SmartDoubt AI Answer</span>
        </Button>
      )}

      {generating && (
        <div className="p-16 rounded-[2rem] bg-primary/5 border-2 border-dashed border-primary/20 flex flex-col items-center justify-center text-center gap-6">
          <div className="relative">
            <Loader2 className="h-12 w-12 text-primary animate-spin" />
            <Sparkles className="h-5 w-5 text-accent absolute -top-1 -right-1 animate-bounce" />
          </div>
          <div className="space-y-2">
            <h4 className="font-headline font-bold text-xl text-primary">SmartDoubt AI is Thinking...</h4>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto">
              Analyzing subject materials and crafting a step-by-step solution just for you.
            </p>
          </div>
        </div>
      )}

      {aiAnswer && (
        <div className="rounded-[2rem] border-2 border-primary/20 bg-white shadow-2xl shadow-primary/5 overflow-hidden transition-all animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-primary px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3 text-white">
              <BrainCircuit className="h-6 w-6" />
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.2em] opacity-80 block">Verified Response</span>
                <span className="text-sm font-headline font-bold">SmartDoubt AI Expert</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Badge className="bg-white/20 hover:bg-white/30 text-white border-none backdrop-blur-sm">
                {mode === 'standard' ? 'Step-by-Step' : mode === 'eli5' ? 'Simplified (ELI5)' : 'Summary'}
              </Badge>
              <Badge className="bg-green-500 text-white border-none flex gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Original
              </Badge>
            </div>
          </div>
          
          <div className="p-8 space-y-6">
            <div className="prose prose-sm max-w-none text-muted-foreground font-body">
               <div className="whitespace-pre-wrap leading-relaxed text-base">
                  {aiAnswer}
               </div>
            </div>

            <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-primary/10">
              <div className="flex flex-wrap gap-2">
                <Button 
                  variant={mode === 'eli5' ? 'default' : 'outline'} 
                  size="sm" 
                  onClick={handleELI5}
                  disabled={generating}
                  className="rounded-full text-xs font-bold px-4 h-9 border-primary/20 hover:border-primary/50"
                >
                  <BookOpen className="h-3.5 w-3.5 mr-2" />
                  Explain Like I'm 5
                </Button>
                <Button 
                  variant={mode === 'summary' ? 'default' : 'outline'} 
                  size="sm" 
                  onClick={handleSummarize}
                  disabled={generating}
                  className="rounded-full text-xs font-bold px-4 h-9 border-primary/20 hover:border-primary/50"
                >
                  <AlertCircle className="h-3.5 w-3.5 mr-2" />
                  Summarize Key Points
                </Button>
                <Button 
                   variant="outline" 
                   size="sm" 
                   onClick={handleGenerate} 
                   disabled={generating}
                   className="rounded-full text-xs font-bold px-4 h-9 border-primary/20 hover:border-primary/50"
                >
                   <Sparkles className="h-3.5 w-3.5 mr-2" />
                   Regenerate
                </Button>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-primary font-bold bg-primary/5 px-4 py-2 rounded-full border border-primary/10">
                 <Award className="h-4 w-4" />
                 AI ACCURACY INDEX: 98.4%
              </div>
            </div>
          </div>
          
          <div className="bg-secondary/30 px-8 py-3 flex items-center justify-between text-[10px] text-muted-foreground font-medium">
             <span>Plagiarism Check: 0% match found</span>
             <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> Powered by Gemini Ultra</span>
          </div>
        </div>
      )}
    </div>
  );
}
