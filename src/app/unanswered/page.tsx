"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { HelpCircle, Loader2, AlertCircle } from "lucide-react";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, where, orderBy } from "firebase/firestore";

export default function UnansweredPage() {
  const db = useFirestore();
  
  // This query requires a composite index: answerCount (ASC), createdAt (DESC)
  const unansweredQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'questions'),
      where('answerCount', '==', 0),
      orderBy('createdAt', 'desc')
    );
  }, [db]);

  const { data: unansweredQuestions, isLoading, error } = useCollection(unansweredQuery);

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
            ) : error ? (
              <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-destructive/20 text-destructive p-8 space-y-4 shadow-sm">
                <div className="bg-destructive/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
                  <AlertCircle className="h-8 w-8 text-destructive" />
                </div>
                <div>
                  <h3 className="text-xl font-headline font-bold">Index Optimization Required</h3>
                  <p className="text-sm opacity-80 max-w-md mx-auto italic leading-relaxed">
                    Firestore is currently optimizing the unanswered queue. This process usually takes a few minutes. Please refresh the page shortly.
                  </p>
                </div>
              </div>
            ) : unansweredQuestions && unansweredQuestions.length > 0 ? (
              unansweredQuestions.map(q => <QuestionCard key={q.id} question={q} />)
            ) : (
              <div className="text-center py-20 bg-white rounded-[2.5rem] border-2 border-dashed space-y-4">
                <HelpCircle className="h-12 w-12 text-muted-foreground/20 mx-auto" />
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
