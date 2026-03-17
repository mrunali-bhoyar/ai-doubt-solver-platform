"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QuestionCard } from "./QuestionCard";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { Loader2, Flame, TrendingUp, Award, Zap } from "lucide-react";

export function QuestionFeed() {
  const db = useFirestore();

  // ALGORITHM: Latest questions
  const latestQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(20));
  }, [db]);

  // ALGORITHM: Trending (Most Views)
  const trendingQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('viewCount', 'desc'), limit(20));
  }, [db]);

  // ALGORITHM: Hot (Most Engagement/Answers)
  const hotQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('answerCount', 'desc'), limit(20));
  }, [db]);

  // ALGORITHM: Top Rated (Most Upvotes)
  const topQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('upvoteCount', 'desc'), limit(20));
  }, [db]);

  const { data: latestQuestions, isLoading: loadingLatest } = useCollection(latestQuery);
  const { data: trendingQuestions, isLoading: loadingTrending } = useCollection(trendingQuery);
  const { data: hotQuestions, isLoading: loadingHot } = useCollection(hotQuery);
  const { data: topQuestions, isLoading: loadingTop } = useCollection(topQuery);

  return (
    <div className="space-y-6">
      <Tabs defaultValue="latest" className="w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-headline font-bold flex items-center gap-2">
            <Zap className="h-6 w-6 text-yellow-500 fill-yellow-500" />
            Discovery Hub
          </h2>
          <TabsList className="bg-secondary/20 border border-border/50 rounded-2xl p-1 h-12">
            <TabsTrigger value="latest" className="rounded-xl px-4 font-bold data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
              Latest
            </TabsTrigger>
            <TabsTrigger value="trending" className="rounded-xl px-4 font-bold data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
              <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
              Trending
            </TabsTrigger>
            <TabsTrigger value="hot" className="rounded-xl px-4 font-bold data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
              <Flame className="h-3.5 w-3.5 mr-1.5" />
              Hot
            </TabsTrigger>
            <TabsTrigger value="top" className="rounded-xl px-4 font-bold data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
              <Award className="h-3.5 w-3.5 mr-1.5" />
              Top
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="latest" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {loadingLatest ? (
            <div className="flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary/30" /></div>
          ) : latestQuestions && latestQuestions.length > 0 ? (
            latestQuestions.map(q => <QuestionCard key={q.id} question={q} />)
          ) : (
            <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed">No questions found yet.</div>
          )}
        </TabsContent>

        <TabsContent value="trending" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {loadingTrending ? (
            <div className="flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary/30" /></div>
          ) : trendingQuestions?.map(q => <QuestionCard key={q.id} question={q} />)}
        </TabsContent>

        <TabsContent value="hot" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {loadingHot ? (
            <div className="flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary/30" /></div>
          ) : hotQuestions?.map(q => <QuestionCard key={q.id} question={q} />)}
        </TabsContent>

        <TabsContent value="top" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {loadingTop ? (
            <div className="flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary/30" /></div>
          ) : topQuestions?.map(q => <QuestionCard key={q.id} question={q} />)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
