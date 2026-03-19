"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { Badge } from "@/components/ui/badge";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { useParams } from "next/navigation";
import { Loader2, SearchX } from "lucide-react";
import { useMemo } from "react";

export default function CategoryPage() {
  const params = useParams();
  const categoryId = params.category as string;
  const categoryName = categoryId.charAt(0).toUpperCase() + categoryId.slice(1);
  const db = useFirestore();

  // Fetch latest questions without complex filters to avoid index requirements
  const allQuestionsQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'questions'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
  }, [db]);

  const { data: rawQuestions, isLoading } = useCollection(allQuestionsQuery);

  // Filter client-side for the specific category
  const filteredQuestions = useMemo(() => {
    if (!rawQuestions) return [];
    return rawQuestions.filter(q => q.categoryId === categoryId);
  }, [rawQuestions, categoryId]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-6 space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-headline font-bold flex items-center gap-3">
              {categoryName}
              <Badge variant="outline" className="rounded-full text-primary border-primary">Category</Badge>
            </h1>
          </div>

          <div className="space-y-4">
            {isLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-10 w-10 animate-spin text-primary/30" />
              </div>
            ) : filteredQuestions.length > 0 ? (
              filteredQuestions.map(q => <QuestionCard key={q.id} question={q} />)
            ) : (
              <div className="text-center py-20 bg-card rounded-[2rem] border-2 border-dashed">
                <SearchX className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-xl font-headline font-bold">No questions found</h3>
                <p className="text-muted-foreground">Be the first to ask a doubt in {categoryName}!</p>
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
