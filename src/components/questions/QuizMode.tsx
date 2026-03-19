"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Loader2, 
  Trophy, 
  Timer, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  BrainCircuit,
  RotateCcw,
  Info
} from "lucide-react";
import { generateQuiz, type GenerateQuizOutput } from "@/ai/flows/generate-quiz-flow";
import { useToast } from "@/hooks/use-toast";

interface QuizModeProps {
  questionTitle: string;
  questionDescription: string;
  subject?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuizMode({ questionTitle, questionDescription, subject, open, onOpenChange }: QuizModeProps) {
  const [loading, setLoading] = useState(false);
  const [quizData, setQuizData] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState<"start" | "playing" | "results">("start");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [answers, setAnswers] = useState<{question: string, selected: number, correct: number, explanation: string}[]>([]);
  
  const { toast } = useToast();

  const startQuiz = async () => {
    setLoading(true);
    try {
      const data = await generateQuiz({ 
        title: questionTitle, 
        description: questionDescription,
        subject 
      });
      setQuizData(data);
      setCurrentStep("playing");
      setCurrentIndex(0);
      setScore(0);
      setTimeLeft(30);
      setAnswers([]);
    } catch (error) {
      toast({ variant: "destructive", title: "Quiz Error", description: "Could not generate a quiz for this topic." });
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = useCallback((index: number) => {
    if (selectedOption !== null || !quizData || typeof quizData === 'string') return;
    
    setSelectedOption(index);
    const question = quizData.questions[currentIndex];
    const isCorrect = index === question.correctIndex;
    
    if (isCorrect) setScore(prev => prev + 1);
    
    setAnswers(prev => [...prev, {
      question: question.question,
      selected: index,
      correct: question.correctIndex,
      explanation: question.explanation
    }]);
  }, [currentIndex, quizData, selectedOption]);

  const nextQuestion = useCallback(() => {
    if (!quizData || typeof quizData === 'string') return;
    if (currentIndex < quizData.questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setTimeLeft(30);
    } else {
      setCurrentStep("results");
    }
  }, [currentIndex, quizData]);

  // Timer logic
  useEffect(() => {
    if (currentStep !== "playing" || selectedOption !== null) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleAnswer(-1); // Time out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentStep, selectedOption, handleAnswer]);

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] rounded-[2rem] overflow-hidden p-0 border-none shadow-2xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Practice Quiz: {questionTitle}</DialogTitle>
          <DialogDescription>
            Testing understanding of the academic doubt through AI-generated multiple choice questions.
          </DialogDescription>
        </DialogHeader>

        {currentStep === "start" && (
          <div className="p-12 text-center space-y-8 bg-gradient-to-b from-primary/5 to-background">
            <div className="bg-primary/10 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto">
              <BrainCircuit className="h-10 w-10 text-primary" />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-headline font-bold">Smart Quiz Mode</h2>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                Test your understanding of this doubt with a 30-second-per-question AI challenge.
              </p>
            </div>
            <Button 
              onClick={startQuiz} 
              disabled={loading}
              className="w-full h-14 rounded-2xl text-lg font-bold bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20"
            >
              {loading ? <Loader2 className="animate-spin h-5 w-5 mr-2" /> : "Start Challenge"}
            </Button>
          </div>
        )}

        {currentStep === "playing" && quizData && (
          <div className="p-8 space-y-8">
            {typeof quizData === 'string' ? (
              <div className="py-12 text-center space-y-6">
                <div className="bg-primary/5 p-6 rounded-full w-fit mx-auto">
                  <Info className="h-10 w-10 text-primary/40" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-lg">AI Quiz Insight</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed italic">"{quizData}"</p>
                </div>
                <Button onClick={() => setCurrentStep("start")} variant="outline" className="rounded-xl px-8">Go Back</Button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    <span className="text-primary">Question {currentIndex + 1}</span>
                    <span>/</span>
                    <span>{quizData.questions.length}</span>
                  </div>
                  <div className={`flex items-center gap-2 font-mono font-bold ${timeLeft < 10 ? 'text-destructive animate-pulse' : 'text-primary'}`}>
                    <Timer className="h-4 w-4" />
                    {timeLeft}s
                  </div>
                </div>

                <Progress value={((currentIndex) / quizData.questions.length) * 100} className="h-2" />

                <div className="space-y-6">
                  <h3 className="text-xl font-headline font-bold leading-tight">
                    {quizData.questions[currentIndex].question}
                  </h3>

                  <div className="grid gap-3">
                    {quizData.questions[currentIndex].options.map((option: string, idx: number) => {
                      const isCorrect = idx === quizData.questions[currentIndex].correctIndex;
                      const isSelected = idx === selectedOption;
                      const showCorrect = selectedOption !== null && isCorrect;
                      const showWrong = isSelected && !isCorrect;

                      return (
                        <button
                          key={idx}
                          disabled={selectedOption !== null}
                          onClick={() => handleAnswer(idx)}
                          className={`w-full p-4 rounded-2xl text-left font-medium transition-all border-2 flex items-center justify-between group
                            ${selectedOption === null ? 'hover:border-primary/50 hover:bg-primary/5 border-border' : 'cursor-default'}
                            ${showCorrect ? 'bg-green-50 border-green-500 text-green-700' : ''}
                            ${showWrong ? 'bg-destructive/5 border-destructive text-destructive' : ''}
                            ${selectedOption !== null && !showCorrect && !showWrong ? 'opacity-50 border-border' : ''}
                          `}
                        >
                          <span>{option}</span>
                          {showCorrect && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                          {showWrong && <XCircle className="h-5 w-5 text-destructive" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedOption !== null && (
                  <div className="animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 bg-secondary/20 rounded-2xl text-sm italic text-muted-foreground mb-6">
                      {quizData.questions[currentIndex].explanation}
                    </div>
                    <Button onClick={nextQuestion} className="w-full h-12 rounded-xl font-bold gap-2">
                      {currentIndex === quizData.questions.length - 1 ? "View Results" : "Next Question"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {currentStep === "results" && quizData && typeof quizData !== 'string' && (
          <div className="p-8 text-center space-y-8">
            <div className="space-y-4">
              <div className="bg-yellow-500/10 w-24 h-24 rounded-full flex items-center justify-center mx-auto border-4 border-yellow-500/20">
                <Trophy className="h-12 w-12 text-yellow-600" />
              </div>
              <h2 className="text-3xl font-headline font-bold">Quiz Complete!</h2>
              <div className="text-5xl font-black text-primary">
                {Math.round((score / quizData.questions.length) * 100)}%
              </div>
              <p className="text-muted-foreground font-medium">
                You got {score} out of {quizData.questions.length} questions correct.
              </p>
            </div>

            <div className="max-h-[200px] overflow-y-auto space-y-3 px-2">
              {answers.map((ans, i) => (
                <div key={i} className="text-left p-3 rounded-xl bg-secondary/10 border text-xs">
                  <p className="font-bold mb-1">{ans.question}</p>
                  <p className={ans.selected === ans.correct ? "text-green-600 font-bold" : "text-destructive font-bold"}>
                    {ans.selected === -1 ? "Timed Out" : `Your answer: ${quizData.questions[i].options[ans.selected]}`}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1 h-12 rounded-xl font-bold">
                Close
              </Button>
              <Button onClick={startQuiz} className="flex-1 h-12 rounded-xl font-bold gap-2">
                <RotateCcw className="h-4 w-4" />
                Try Again
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}