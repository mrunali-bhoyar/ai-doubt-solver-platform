import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionFeed } from "@/components/questions/QuestionFeed";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { AskQuestionHero } from "@/components/questions/AskQuestionHero";
import { Sparkles, BrainCircuit, Users, Award } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-6 space-y-8">
          <div className="bg-gradient-to-br from-primary to-accent p-8 rounded-[2.5rem] text-white shadow-2xl shadow-primary/30 relative overflow-hidden">
             <BrainCircuit className="absolute -right-10 -bottom-10 h-64 w-64 text-white/10" />
             <div className="relative z-10 space-y-4">
               <div className="flex items-center gap-2 bg-white/20 backdrop-blur-md w-fit px-3 py-1 rounded-full border border-white/20">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">New: AI Explain Like I'm 5</span>
               </div>
               <h1 className="text-4xl font-headline font-bold leading-tight">Master your academic <br/>doubts with SmartDoubt.</h1>
               <div className="flex gap-6 pt-4">
                  <div className="flex items-center gap-2">
                     <Users className="h-5 w-5 text-white/70" />
                     <span className="text-sm font-medium">10k+ Solvers</span>
                  </div>
                  <div className="flex items-center gap-2">
                     <Award className="h-5 w-5 text-white/70" />
                     <span className="text-sm font-medium">Verified AI Results</span>
                  </div>
               </div>
             </div>
          </div>

          <AskQuestionHero />
          <QuestionFeed />
        </main>

        <aside className="hidden lg:block lg:col-span-3">
          <TrendingQuestions />
        </aside>
      </div>
    </div>
  );
}
