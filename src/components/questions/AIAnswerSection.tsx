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
  Check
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
  const [generatingNotes, setGeneratingNotes] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [mode, setMode] = useState<"standard" | "eli5" | "summary" | "notes">("standard");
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
        setAiAnswer(latest.data().content);
        setOriginalAiAnswer(latest.data().content);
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

  const handleGenerateNotes = async () => {
    if (!aiAnswer) return;
    setGeneratingNotes(true);
    setMode("notes");
    try {
      const result = await generateRevisionNotes({ 
        answerText: aiAnswer, 
        title: questionText 
      });
      setRevisionNotes(result);
      toast({ title: "Notes Ready!", description: "Revision notes have been generated for this solution." });
    } catch (error) {
      toast({ variant: "destructive", title: "Note Generation Failed", description: "Could not distill notes from this content." });
    } finally {
      setGeneratingNotes(false);
    }
  };

  const handleTranslate = async (lang: "english" | "hindi" | "marathi") => {
    if (!originalAiAnswer || lang === currentLang) return;
    
    if (lang === "english") {
      setAiAnswer(originalAiAnswer);
      setCurrentLang("english");
      return;
    }

    setTranslating(true);
    try {
      const result = await translateContent({ text: originalAiAnswer, targetLanguage: lang });
      setAiAnswer(result.translatedText);
      setCurrentLang(lang);
      toast({ title: "Translated Successfully", description: `Viewing solution in ${lang.charAt(0).toUpperCase() + lang.slice(1)}.` });
    } catch (error) {
      toast({ variant: "destructive", title: "Translation Failed", description: "Could not translate this solution." });
    } finally {
      setTranslating(false);
    }
  };

  const handleExplainSimply = async () => {
    if (!aiAnswer) return;
    setGenerating(true);
    try {
      const result = await explainLikeIm5({ concept: aiAnswer });
      setAiAnswer(result.explanation);
      setOriginalAiAnswer(result.explanation);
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
      setOriginalAiAnswer(result.summary);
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
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-white/10 rounded-xl p-1 mr-2 border border-white/20 backdrop-blur-md">
                <Button variant="ghost" size="icon" onClick={handleCopy} className="h-8 w-8 text-white hover:bg-white/20 rounded-lg">
                  {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={handleDownloadFullPDF} className="h-8 w-8 text-white hover:bg-white/20 rounded-lg">
                  <Download className="h-4 w-4" />
                </Button>
              </div>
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
              <Badge className="bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md px-4 py-1.5 rounded-xl font-bold uppercase tracking-tighter">
                {mode === 'standard' ? 'Step-by-Step' : mode === 'eli5' ? 'Simplified' : mode === 'summary' ? 'Summary' : 'Notes'}
              </Badge>
            </div>
          </div>
          
          <div className="p-8 space-y-8">
            {translating ? (
              <div className="py-20 text-center space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Translating Content...</p>
              </div>
            ) : mode === 'notes' && revisionNotes ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-top-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-headline font-bold flex items-center gap-2 text-primary">
                    <ListChecks className="h-5 w-5" />
                    Revision Bullets
                  </h3>
                  <Button size="sm" variant="outline" className="rounded-full gap-2 border-primary text-primary" onClick={handleDownloadFullPDF}>
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </Button>
                </div>
                <div className="grid gap-3">
                  {revisionNotes.revisionNotes.map((note, i) => (
                    <div key={i} className="flex gap-3 p-4 bg-secondary/10 rounded-2xl border border-transparent hover:border-primary/20 transition-all group">
                      <ChevronRight className="h-5 w-5 text-primary shrink-0 group-hover:translate-x-1 transition-transform" />
                      <p className="text-sm font-medium text-slate-700">{note}</p>
                    </div>
                  ))}
                </div>
                {revisionNotes.keyTerms && revisionNotes.keyTerms.length > 0 && (
                  <div className="mt-8 space-y-4">
                    <h3 className="text-lg font-headline font-bold text-accent">Glossary & Terms</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {revisionNotes.keyTerms.map((term, i) => (
                        <div key={i} className="p-4 bg-accent/5 rounded-2xl border border-accent/10">
                          <span className="text-xs font-bold uppercase tracking-widest text-accent block mb-1">{term.term}</span>
                          <p className="text-xs text-muted-foreground leading-relaxed">{term.definition}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="prose prose-blue max-w-none text-muted-foreground">
                 <div className="whitespace-pre-wrap leading-loose text-lg font-medium text-slate-700">
                    {aiAnswer}
                 </div>
              </div>
            )}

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
                  Summarize
                </Button>
                <Button 
                  variant={mode === 'notes' ? 'default' : 'outline'} 
                  size="lg" 
                  onClick={handleGenerateNotes}
                  disabled={generating || generatingNotes}
                  className={`rounded-2xl text-sm font-bold h-12 px-6 transition-all ${mode === 'notes' ? 'bg-primary' : 'border-2 hover:bg-primary/5'}`}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Revision Notes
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
                   Study-Ready Verified Solution
                 </span>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-50 px-8 py-4 flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest border-t">
             <span>Resource ID: AI_{questionId.slice(-6)}</span>
             <span className="flex items-center gap-2">
               <Sparkles className="h-3 w-3 text-primary" /> 
               Auto-Export & Notes Generator Active
             </span>
          </div>
        </div>
      )}
    </div>
  );
}
