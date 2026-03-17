"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QuestionCard } from "./QuestionCard";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { Loader2 } from "lucide-react";

export function QuestionFeed() {
  const db = useFirestore();

  const latestQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(20));
  }, [db]);

  const trendingQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('viewCount', 'desc'), limit(20));
  }, [db]);

  const topQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('upvoteCount', 'desc'), limit(20));
  }, [db]);

  const { data: latestQuestions, isLoading: loadingLatest } = useCollection(latestQuery);
  const { data: trendingQuestions, isLoading: loadingTrending } = useCollection(trendingQuery);
  const { data: topQuestions, isLoading: loadingTop } = useCollection(topQuery);

  return (
    <div className="space-y-6">
      <Tabs defaultValue="latest" className="w-full">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-headline font-bold">Question Hub</h2>
          <TabsList className="bg-white/50 border border-border rounded-full p-1 h-10">
            <TabsTrigger value="latest" className="rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-white">
              Latest
            </TabsTrigger>
            <TabsTrigger value="trending" className="rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-white">
              Trending
            </TabsTrigger>
            <TabsTrigger value="top" className="rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-white">
              Top Rated
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="latest" className="space-y-4">
          {loadingLatest ? (
            <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : latestQuestions && latestQuestions.length > 0 ? (
            latestQuestions.map(q => <QuestionCard key={q.id} question={q} />)
          ) : (
            <div className="text-center py-10 text-muted-foreground">No questions found. Be the first to ask!</div>
          )}
        </TabsContent>
        <TabsContent value="trending" className="space-y-4">
          {loadingTrending ? (
            <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : trendingQuestions?.map(q => <QuestionCard key={q.id} question={q} />)}
        </TabsContent>
        <TabsContent value="top" className="space-y-4">
          {loadingTop ? (
            <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : topQuestions?.map(q => <QuestionCard key={q.id} question={q} />)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
