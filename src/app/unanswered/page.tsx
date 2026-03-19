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
  
  const unansweredQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'questions'),
      where('answerCount', '==', 0),
      orderBy('createdAt', 'desc')
    );
  }, [db]);

  const { data: unansweredQuestions, isLoading, error } = useCollection(unansweredQuery);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-6 space-y-8">
          <div className="bg-primary/5 rounded-3xl p-8 border border-primary/10">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-primary rounded-2xl">
                <HelpCircle className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-headline font-bold text-primary">Unanswered Doubts</h1>
                <p className="text-muted-foreground text-sm">Help the community and earn +5 points for every helpful answer!</p>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            {isLoading ? (
              <div className="flex justify-center py-20"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>
            ) : error ? (
              <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-destructive/20 text-destructive p-8 space-y-2">
                <AlertCircle className="h-10 w-10 mx-auto opacity-50" />
                <h3 className="font-headline font-bold">Index Initialization</h3>
                <p className="text-xs italic opacity-70">Firestore is optimizing the unanswered queue. Please check back in a moment.</p>
              </div>
            ) : unansweredQuestions && unansweredQuestions.length > 0 ? (
              unansweredQuestions.map(q => <QuestionCard key={q.id} question={q} />)
            ) : (
              <div className="text-center py-20 text-muted-foreground">Hooray! No unanswered doubts found.</div>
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