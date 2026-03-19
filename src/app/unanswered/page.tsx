"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { HelpCircle, Loader2, SearchX } from "lucide-react";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { useMemo } from "react";

export default function UnansweredPage() {
  const db = useFirestore();
  
  // Use a simple query to avoid composite index requirements
  const latestQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'questions'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
  }, [db]);

  const { data: rawQuestions, isLoading } = useCollection(latestQuery);

  // Filter for unanswered questions client-side
  const unansweredQuestions = useMemo(() => {
    if (!rawQuestions) return [];
    return rawQuestions.filter(q => (q.answerCount || 0) === 0);
  }, [rawQuestions]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5FB]">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-6 space-y-8">
          <div className="bg-primary/5 rounded-3xl p-8 border border-primary/10">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-primary rounded-2xl shadow-lg shadow-primary/20">
                <HelpCircle className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-headline font-bold text-primary">Unanswered Doubts</h1>
                <p className="text-muted-foreground text-sm font-medium">Help the community and earn +5 reputation points for every solution!</p>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            {isLoading ? (
              <div className="flex justify-center py-20"><Loader2 className="animate-spin h-10 w-10 text-primary/30" /></div>
            ) : unansweredQuestions.length > 0 ? (
              unansweredQuestions.map(q => <QuestionCard key={q.id} question={q} />)
            ) : (
              <div className="text-center py-20 bg-white rounded-[2.5rem] border-2 border-dashed space-y-4">
                <SearchX className="h-12 w-12 text-muted-foreground/20 mx-auto" />
                <div className="space-y-1">
                  <h3 className="font-bold text-lg">Hooray! No unanswered doubts.</h3>
                  <p className="text-sm text-muted-foreground">The community is caught up! Check back later for more challenges.</p>
                </div>
              </div>
            )}
          </div>
        </main>
        <aside className="hidden lg:block lg:col-span-3">
          <TrendingQuestions />
        </aside>
      </div>
    </div>
  );
}
