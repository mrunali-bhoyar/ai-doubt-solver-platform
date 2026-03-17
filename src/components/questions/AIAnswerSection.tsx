"use client";

import { useState, useEffect } from "react";
import { 
  Sparkles, 
  Award, 
  Loader2, 
  BrainCircuit, 
  BookOpen, 
  AlertCircle, 
  RefreshCw,
  FileText,
  Download,
  ListChecks,
  ChevronRight,
  Languages,
  Copy,
  Check,
  Zap,
  GraduationCap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { instantAIAnswerGeneration } from "@/ai/flows/instant-ai-answer-generation-flow";
import { explainLikeIm5 } from "@/ai/flows/ai-explain-like-im-5-mode";
import { aiAnswerSummarization } from "@/ai/flows/ai-answer-summarization.ts";
import { generateRevisionNotes, type GenerateRevisionNotesOutput } from "@/ai/flows/generate-revision-notes-flow";
import { translateContent } from "@/ai/flows/translate-content-flow";
import { generateExamAnswer } from "@/ai/flows/generate-exam-answer-flow";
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
  const [originalAiAnswer, setOriginalAiAnswer] = useState<string | null>(null);
  const [revisionNotes, setRevisionNotes] = useState<GenerateRevisionNotesOutput | null>(null);
  const [generating, setGenerating] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [mode, setMode] = useState<"standard" | "eli5" | "exam" | "summary" | "notes">("standard");
  const [currentLang, setCurrentLang] = useState<"english" | "hindi" | "marathi">("english");
  const [copied, setCopied] = useState(false);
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
        const content = latest.data().content;
        setAiAnswer(content);
        setOriginalAiAnswer(content);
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
      setOriginalAiAnswer(result.answer);
      setMode("standard");
      setCurrentLang("english");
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

  const handleModeChange = async (newMode: "standard" | "eli5" | "exam") => {
    if (newMode === mode || !originalAiAnswer) return;
    
    setGenerating(true);
    setMode(newMode);
    
    try {
      if (newMode === "standard") {
        setAiAnswer(originalAiAnswer);
      } else if (newMode === "eli5") {
        const result = await explainLikeIm5({ concept: originalAiAnswer });
        setAiAnswer(result.explanation);
      } else if (newMode === "exam") {
        const result = await generateExamAnswer({ originalAnswer: originalAiAnswer, subject });
        setAiAnswer(result.examAnswer);
      }
      setCurrentLang("english");
    } catch (error) {
      toast({ variant: "destructive", title: "Transformation Failed", description: "Could not apply the requested explanation mode." });
      setMode("standard");
      setAiAnswer(originalAiAnswer);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!aiAnswer) return;
    navigator.clipboard.writeText(aiAnswer);
    setCopied(true);
    toast({ title: "Copied!", description: "Solution copied to clipboard." });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadFullPDF = () => {
    if (!aiAnswer) return;
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const content = `
      <html>
        <head>
          <title>Verified Solution - SmartDoubt AI</title>
          <style>
            body { font-family: 'Inter', sans-serif; padding: 40px; color: #1a1a2e; line-height: 1.6; }
            .header { border-bottom: 2px solid #3333cc; margin-bottom: 30px; padding-bottom: 10px; display: flex; align-items: center; justify-content: space-between; }
            h1 { color: #3333cc; margin: 0; font-size: 1.5rem; }
            .badge { background: #3333cc; color: white; padding: 4px 12px; border-radius: 20px; font-size: 0.7rem; font-weight: bold; text-transform: uppercase; }
            .question { background: #f4f5fb; padding: 20px; border-radius: 12px; border-left: 4px solid #4d8eff; margin-bottom: 30px; }
            .question-label { font-weight: bold; color: #4d8eff; font-size: 0.8rem; text-transform: uppercase; margin-bottom: 8px; display: block; }
            .solution { white-space: pre-wrap; font-size: 1.1rem; color: #374151; }
            .footer { margin-top: 50px; font-size: 0.8rem; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 10px; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>SmartDoubt AI Solution</h1>
            <span class="badge">Verified Academic Record</span>
          </div>
          <div class="question">
            <span class="question-label">Academic Doubt</span>
            <div>${questionText}</div>
          </div>
          <div class="solution">
            ${aiAnswer}
          </div>
          <div class="footer">
            Generated by SmartDoubt AI Engine - Your Academic Partner. Visit smartdoubt.ai
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
    printWindow.print();
  };

  const handleTranslate = async (lang: "english" | "hindi" | "marathi") => {
    if (!aiAnswer || lang === currentLang) return;
    
    if (lang === "english") {
      setAiAnswer(originalAiAnswer);
      setCurrentLang("english");
      return;
    }

    setTranslating(true);
    try {
      const result = await translateContent({ text: aiAnswer, targetLanguage: lang });
      setAiAnswer(result.translatedText);
      setCurrentLang(lang);
      toast({ title: "Translated Successfully", description: `Viewing solution in ${lang.charAt(0).toUpperCase() + lang.slice(1)}.` });
    } catch (error) {
      toast({ variant: "destructive", title: "Translation Failed", description: "Could not translate this solution." });
    } finally {
      setTranslating(false);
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
            <h4 className="font-headline font-bold text-2xl text-primary">SmartDoubt AI is Processing...</h4>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
              We're rewriting the solution to match your selected mode.
            </p>
          </div>
        </div>
      )}

      {aiAnswer && !generating && (
        <div className="rounded-[2.5rem] border-2 border-primary/10 bg-white shadow-2xl shadow-primary/5 overflow-hidden transition-all animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-primary p-8 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4 text-white">
              <div className="bg-white/20 p-3 rounded-2xl">
                <BrainCircuit className="h-8 w-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.2em] opacity-80">Explain in 3 Modes</span>
                  <Badge className="bg-green-500 text-white text-[8px] h-4 border-none">ACTIVE</Badge>
                </div>
                <span className="text-xl font-headline font-bold">AI Response Engine</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 bg-white/10 p-1 rounded-2xl backdrop-blur-md">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleModeChange("standard")}
                className={`rounded-xl h-10 px-4 text-[10px] font-black uppercase transition-all ${mode === 'standard' ? 'bg-white text-primary shadow-sm' : 'text-white hover:bg-white/10'}`}
              >
                <Zap className="h-3.5 w-3.5 mr-1.5" />
                Normal
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleModeChange("eli5")}
                className={`rounded-xl h-10 px-4 text-[10px] font-black uppercase transition-all ${mode === 'eli5' ? 'bg-white text-primary shadow-sm' : 'text-white hover:bg-white/10'}`}
              >
                <BookOpen className="h-3.5 w-3.5 mr-1.5" />
                Simple
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleModeChange("exam")}
                className={`rounded-xl h-10 px-4 text-[10px] font-black uppercase transition-all ${mode === 'exam' ? 'bg-white text-primary shadow-sm' : 'text-white hover:bg-white/10'}`}
              >
                <GraduationCap className="h-3.5 w-3.5 mr-1.5" />
                Exam Ready
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md px-4 py-1.5 rounded-xl font-bold uppercase tracking-tighter gap-2">
                    <Languages className="h-4 w-4" />
                    {currentLang.toUpperCase()}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="rounded-xl">
                  <DropdownMenuItem onClick={() => handleTranslate("english")} className="cursor-pointer font-bold">English</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleTranslate("hindi")} className="cursor-pointer font-bold text-primary">हिंदी (Hindi)</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleTranslate("marathi")} className="cursor-pointer font-bold text-accent">मराठी (Marathi)</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <div className="flex items-center bg-white/10 rounded-xl p-1 border border-white/20 backdrop-blur-md">
                <Button variant="ghost" size="icon" onClick={handleCopy} className="h-8 w-8 text-white hover:bg-white/20 rounded-lg">
                  {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={handleDownloadFullPDF} className="h-8 w-8 text-white hover:bg-white/20 rounded-lg">
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          
          <div className="p-8 space-y-8 min-h-[300px]">
            {translating ? (
              <div className="py-20 text-center space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Translating Content...</p>
              </div>
            ) : (
              <div className="prose prose-blue max-w-none animate-in fade-in duration-500">
                 <div className="whitespace-pre-wrap leading-loose text-lg font-medium text-slate-700">
                    {aiAnswer}
                 </div>
              </div>
            )}

            <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${mode === 'exam' ? 'bg-amber-100 text-amber-600' : mode === 'eli5' ? 'bg-blue-100 text-blue-600' : 'bg-primary/10 text-primary'}`}>
                  {mode === 'exam' ? <GraduationCap className="h-5 w-5" /> : mode === 'eli5' ? <BookOpen className="h-5 w-5" /> : <Zap className="h-5 w-5" />}
                </div>
                <div className="space-y-0.5">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground leading-none">Current Explanation Style</p>
                  <p className="text-sm font-bold text-slate-800">
                    {mode === 'standard' ? 'Standard Academic Breakdown' : mode === 'eli5' ? 'Simplified Analogy Mode' : 'High-Scoring Exam Structure'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 bg-secondary/30 px-6 py-3 rounded-2xl border border-border">
                 <Award className="h-5 w-5 text-accent" />
                 <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                   Study-Ready Mode Active
                 </span>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-50 px-8 py-4 flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest border-t">
             <span>Response ID: SD_{mode.toUpperCase()}_{questionId.slice(-4)}</span>
             <span className="flex items-center gap-2">
               <Sparkles className="h-3 w-3 text-primary" /> 
               Multi-Mode Explainer Active
             </span>
          </div>
        </div>
      )}
    </div>
  );
}
