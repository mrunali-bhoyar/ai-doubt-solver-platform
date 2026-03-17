
"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { useSearchParams } from "next/navigation";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy } from "firebase/firestore";
import { Loader2, SearchX } from "lucide-react";

export default function SearchResultsPage() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || "";
  const db = useFirestore();

  // Firestore doesn't support partial keyword matching natively without 3rd party.
  // For this implementation, we fetch latest and filter client-side for the prototype.
  const allQuestionsQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('createdAt', 'desc'));
  }, [db]);

  const { data: questions, isLoading } = useCollection(allQuestionsQuery);

  const filteredQuestions = questions?.filter(question => 
    question.title.toLowerCase().includes(q.toLowerCase()) ||
    question.description.toLowerCase().includes(q.toLowerCase()) ||
    question.tagIds?.some((tag: string) => tag.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-headline font-bold">Search Results</h1>
            <p className="text-muted-foreground">
              Showing results for: <span className="font-bold text-primary">"{q}"</span>
            </p>
          </div>

          <div className="space-y-4">
            {isLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
              </div>
            ) : filteredQuestions && filteredQuestions.length > 0 ? (
              filteredQuestions.map(question => (
                <QuestionCard key={question.id} question={question} />
              ))
            ) : (
              <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed">
                <SearchX className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-headline font-bold">No results found</h3>
                <p className="text-muted-foreground">Try adjusting your search keywords or topic.</p>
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
