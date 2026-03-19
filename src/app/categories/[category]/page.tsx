"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { Badge } from "@/components/ui/badge";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, where, orderBy } from "firebase/firestore";
import { useParams } from "next/navigation";
import { Loader2, SearchX, AlertCircle } from "lucide-react";

export default function CategoryPage() {
  const params = useParams();
  const categoryId = params.category as string;
  const categoryName = categoryId.charAt(0).toUpperCase() + categoryId.slice(1);
  const db = useFirestore();

  const categoryQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'questions'),
      where('categoryId', '==', categoryId),
      orderBy('createdAt', 'desc')
    );
  }, [db, categoryId]);

  const { data: questions, isLoading, error } = useCollection(categoryQuery);

  return (
    <div className="min-h-screen flex flex-col">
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
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
              </div>
            ) : error ? (
              <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-destructive/20 text-destructive p-8 space-y-4">
                <AlertCircle className="h-12 w-12 mx-auto" />
                <div>
                  <h3 className="text-xl font-headline font-bold">Query Index Required</h3>
                  <p className="text-sm opacity-80 max-w-md mx-auto italic">
                    This subject view requires a composite index. It may take a few minutes to build in the Firebase Console.
                  </p>
                </div>
              </div>
            ) : questions && questions.length > 0 ? (
              questions.map(q => <QuestionCard key={q.id} question={q} />)
            ) : (
              <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed">
                <SearchX className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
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