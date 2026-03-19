"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { 
  Calendar as CalendarIcon, 
  Loader2, 
  Sparkles, 
  CheckCircle2, 
  BookOpen, 
  Clock,
  ArrowRight,
  Lightbulb,
  X,
  RotateCcw,
  BarChart3,
  TrendingUp,
  Target
} from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useUser } from "@/firebase";
import { generateStudyPlan, type StudyPlanOutput } from "@/ai/flows/generate-study-plan-flow";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function StudyPlannerPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [date, setDate] = useState<Date>();
  const [subjects, setSubjects] = useState<string[]>([]);
  const [currentSubject, setCurrentSubject] = useState("");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<any>(null);

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentSubject.trim() && !subjects.includes(currentSubject.trim())) {
      setSubjects([...subjects, currentSubject.trim()]);
      setCurrentSubject("");
    }
  };

  const removeSubject = (index: number) => {
    setSubjects(subjects.filter((_, i) => i !== index));
  };

  const handleGeneratePlan = async () => {
    if (!date || subjects.length === 0) {
      toast({ title: "Details Required", description: "Please select an exam date and add at least one subject." });
      return;
    }

    setLoading(true);
    try {
      const result = await generateStudyPlan({
        examDate: format(date, "PPP"),
        weakSubjects: subjects,
        userName: user?.displayName || "Student"
      });
      setPlan(result);
      toast({ title: "Roadmap Built", description: "AI has generated your analytic study roadmap." });
    } catch (error) {
      toast({ variant: "destructive", title: "Generation Failed", description: "AI counselor is currently busy." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5FB]">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-9 space-y-8">
          <div className="bg-gradient-to-br from-indigo-600 to-primary p-10 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
             <CalendarIcon className="absolute -right-10 -bottom-10 h-64 w-64 text-white/10" />
             <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-md w-fit px-3 py-1 rounded-full border border-white/20">
                   <Sparkles className="h-4 w-4" />
                   <span className="text-[10px] font-bold uppercase tracking-widest">Powered by SmartDoubt AI</span>
                </div>
                <h1 className="text-4xl font-headline font-bold">Analytic Study Roadmap</h1>
                <p className="text-indigo-100 max-w-lg">
                  Get a data-driven preparation schedule. We calculate subject weightage and daily blocks to ensure you master your weak areas before the exam.
                </p>
             </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            <div className="xl:col-span-1 space-y-6">
              <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
                <CardHeader className="bg-secondary/20 border-b">
                  <CardTitle className="text-lg">Set Plan Parameters</CardTitle>
                  <CardDescription>Configure your exam targets</CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-2">
                    <Label>Exam Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full h-12 justify-start text-left font-normal rounded-xl",
                            !date && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date ? format(date, "PPP") : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 rounded-2xl" align="start">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={setDate}
                          initialFocus
                          disabled={(date) => date < new Date()}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-4">
                    <Label>Weak Subjects</Label>
                    <form onSubmit={handleAddSubject} className="flex gap-2">
                      <Input 
                        placeholder="e.g. Quantum Physics" 
                        value={currentSubject}
                        onChange={(e) => setCurrentSubject(e.target.value)}
                        className="rounded-xl h-12"
                      />
                      <Button type="submit" size="icon" className="h-12 w-12 rounded-xl shrink-0">
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </form>
                    <div className="flex flex-wrap gap-2">
                      {subjects.map((s, i) => (
                        <Badge key={i} variant="secondary" className="rounded-full px-3 py-1.5 flex items-center gap-2 group">
                          {s}
                          <button onClick={() => removeSubject(i)} className="text-muted-foreground hover:text-destructive transition-colors">
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                      {subjects.length === 0 && (
                        <p className="text-xs text-muted-foreground italic">Add subjects you want to focus on.</p>
                      )}
                    </div>
                  </div>

                  <Button 
                    onClick={handleGeneratePlan} 
                    disabled={loading || !date || subjects.length === 0}
                    className="w-full h-14 rounded-2xl font-bold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 gap-3"
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <BarChart3 className="h-5 w-5" />}
                    Build Roadmap
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="xl:col-span-2 space-y-6">
              {loading ? (
                <div className="h-[400px] flex flex-col items-center justify-center text-center space-y-6 bg-white rounded-[2.5rem] border-2 border-dashed">
                  <div className="relative">
                    <div className="h-20 w-20 rounded-full border-4 border-primary/10 border-t-primary animate-spin" />
                    <Sparkles className="h-8 w-8 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold">Analyzing Subject Weightage...</h3>
                    <p className="text-sm text-muted-foreground max-w-xs">AI is calculating time blocks and priority scores based on your exam date.</p>
                  </div>
                </div>
              ) : plan ? (
                typeof plan === 'string' ? (
                  <div className="h-[400px] flex flex-col items-center justify-center text-center space-y-6 bg-white rounded-[2.5rem] border-2 border-dashed p-12 animate-in fade-in slide-in-from-bottom-2">
                    <div className="bg-primary/5 p-6 rounded-full">
                      <Target className="h-12 w-12 text-primary/40" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-bold">Academic Insight</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed italic max-w-md mx-auto">"{plan}"</p>
                    </div>
                    <Button variant="outline" onClick={() => setPlan(null)} className="rounded-xl font-bold gap-2">
                      <RotateCcw className="h-4 w-4" />
                      Try Building Plan Again
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="flex items-center justify-between px-4">
                      <div className="space-y-1">
                        <h2 className="text-2xl font-headline font-bold">{plan.planTitle || 'Your Analytic Roadmap'}</h2>
                        <div className="flex items-center gap-4">
                          <p className="text-sm text-muted-foreground font-bold uppercase tracking-widest flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary" />
                            {plan.daysRemaining} Days Remaining
                          </p>
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">AI Optimized</Badge>
                        </div>
                      </div>
                      <Button variant="outline" className="rounded-xl font-bold hidden sm:flex" onClick={() => window.print()}>Export Plan</Button>
                    </div>

                    {/* Analytics Section */}
                    {plan.subjectWeightage && (
                      <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
                        <CardHeader className="bg-primary/5 p-6">
                          <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-primary" />
                            Subject Priority Matrix
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                            {plan.subjectWeightage.map((item: any, i: number) => (
                              <div key={i} className="space-y-2">
                                <div className="flex items-center justify-between text-xs font-bold uppercase">
                                  <span>{item.subject}</span>
                                  <span className="text-primary">{item.percentage}% Effort</span>
                                </div>
                                <Progress value={item.percentage} className="h-2 rounded-full" />
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    <div className="grid gap-6">
                      <h3 className="px-4 text-xs font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4" />
                        Daily Execution Blocks
                      </h3>
                      {plan.schedule && Array.isArray(plan.schedule) ? plan.schedule.map((day: any, i: number) => (
                        <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-all group">
                          <div className="flex flex-col md:flex-row">
                            <div className="w-full md:w-40 bg-secondary/30 p-6 flex flex-col items-center justify-center border-r">
                              <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">{day.day}</span>
                              <div className="h-12 w-12 bg-white rounded-2xl flex items-center justify-center shadow-sm mt-2 group-hover:scale-110 transition-transform">
                                <BookOpen className="h-6 w-6 text-primary" />
                              </div>
                            </div>
                            <CardContent className="p-6 flex-1 space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-4">
                                <h4 className="text-xl font-bold text-slate-800">{day.focus}</h4>
                                <Badge className="bg-primary/10 text-primary border-none rounded-lg px-3 py-1 font-bold">
                                  {day.duration}
                                </Badge>
                              </div>
                              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {day.tasks && day.tasks.map((task: string, j: number) => (
                                  <li key={j} className="flex items-start gap-2 text-sm text-slate-600">
                                    <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                                    {task}
                                  </li>
                                ))}
                              </ul>
                            </CardContent>
                          </div>
                        </Card>
                      )) : (
                        <div className="p-8 text-center bg-secondary/5 rounded-3xl border-2 border-dashed">
                          <p className="text-sm text-muted-foreground">The AI provided an insight instead of a schedule. Please rephrase your subjects for a detailed plan.</p>
                        </div>
                      )}
                    </div>

                    {plan.expertTips && Array.isArray(plan.expertTips) && plan.expertTips.length > 0 && (
                      <div className="bg-accent/5 border border-accent/10 rounded-[2rem] p-8 space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="bg-accent/10 p-2 rounded-xl">
                            <Lightbulb className="h-6 w-6 text-accent" />
                          </div>
                          <h3 className="text-lg font-bold text-accent">Expert Preparation Tips</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {plan.expertTips.map((tip: string, i: number) => (
                            <div key={i} className="p-4 bg-white/50 rounded-2xl border border-white">
                              <p className="text-xs font-medium text-slate-700 leading-relaxed italic">"{tip}"</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              ) : (
                <div className="h-[500px] flex flex-col items-center justify-center text-center space-y-6 bg-white rounded-[2.5rem] border-2 border-dashed">
                  <div className="bg-secondary/30 p-10 rounded-full">
                    <CalendarIcon className="h-16 w-16 text-muted-foreground/30" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold text-slate-400">Ready to prepare?</h3>
                    <p className="text-sm text-muted-foreground max-w-xs mx-auto">Fill out your exam details on the left to see your AI-optimized analytic roadmap.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
