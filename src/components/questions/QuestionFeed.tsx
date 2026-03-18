"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QuestionCard } from "./QuestionCard";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { Loader2, Flame, TrendingUp, Award, Zap, Filter, SearchX } from "lucide-react";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuRadioGroup, 
  DropdownMenuRadioItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";

export function QuestionFeed() {
  const db = useFirestore();
  const [difficultyFilter, setDifficultyFilter] = useState<string>("all");

  // We simplify queries by removing 'where' filters that require composite indexes
  // and performing filtering client-side for a more reliable prototype experience.
  const latestQuery = useMemoFirebase(() => query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(50)), [db]);
  const trendingQuery = useMemoFirebase(() => query(collection(db, 'questions'), orderBy('viewCount', 'desc'), limit(50)), [db]);
  const hotQuery = useMemoFirebase(() => query(collection(db, 'questions'), orderBy('answerCount', 'desc'), limit(50)), [db]);
  const topQuery = useMemoFirebase(() => query(collection(db, 'questions'), orderBy('upvoteCount', 'desc'), limit(50)), [db]);

  const { data: latestRaw, isLoading: loadingLatest } = useCollection(latestQuery);
  const { data: trendingRaw, isLoading: loadingTrending } = useCollection(trendingQuery);
  const { data: hotRaw, isLoading: loadingHot } = useCollection(hotQuery);
  const { data: topRaw, isLoading: loadingTop } = useCollection(topQuery);

  const filterQuestions = (questions: any[] | null) => {
    if (!questions) return [];
    if (difficultyFilter === "all") return questions;
    return questions.filter(q => q.difficulty === difficultyFilter);
  };

  const latestQuestions = useMemo(() => filterQuestions(latestRaw), [latestRaw, difficultyFilter]);
  const trendingQuestions = useMemo(() => filterQuestions(trendingRaw), [trendingRaw, difficultyFilter]);
  const hotQuestions = useMemo(() => filterQuestions(hotRaw), [hotRaw, difficultyFilter]);
  const topQuestions = useMemo(() => filterQuestions(topRaw), [topRaw, difficultyFilter]);

  const renderContent = (questions: any[], loading: boolean) => {
    if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary/30" /></div>;
    if (!questions || questions.length === 0) {
      return (
        <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed space-y-4">
          <SearchX className="h-12 w-12 text-muted-foreground/30 mx-auto" />
          <div className="space-y-1">
            <p className="font-bold text-slate-800">No doubts found</p>
            <p className="text-xs text-muted-foreground">Try changing the difficulty filter or discovery tab.</p>
          </div>
        </div>
      );
    }
    return questions.map(q => <QuestionCard key={q.id} question={q} />);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="latest" className="w-full">
        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-headline font-bold flex items-center gap-2">
              <Zap className="h-6 w-6 text-yellow-500 fill-yellow-500" />
              Discovery Hub
            </h2>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="rounded-full h-9 border-primary/20 text-primary bg-primary/5 hover:bg-primary/10 gap-2 font-bold text-[10px] uppercase">
                  <Filter className="h-3.5 w-3.5" />
                  Difficulty: {difficultyFilter}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="rounded-xl">
                <DropdownMenuRadioGroup value={difficultyFilter} onValueChange={setDifficultyFilter}>
                  <DropdownMenuRadioItem value="all" className="font-bold cursor-pointer">All Levels</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="easy" className="text-green-600 font-bold cursor-pointer">Easy Doubts</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="medium" className="text-amber-600 font-bold cursor-pointer">Medium Doubts</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="hard" className="text-indigo-600 font-bold cursor-pointer">Hard Doubts</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <TabsList className="bg-secondary/20 border border-border/50 rounded-2xl p-1 h-12 overflow-x-auto w-full xl:w-auto flex">
            <TabsTrigger value="latest" className="rounded-xl px-4 font-bold data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm flex-1 xl:flex-none">
              Latest
            </TabsTrigger>
            <TabsTrigger value="trending" className="rounded-xl px-4 font-bold data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm flex-1 xl:flex-none">
              <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
              Trending
            </TabsTrigger>
            <TabsTrigger value="hot" className="rounded-xl px-4 font-bold data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm flex-1 xl:flex-none">
              <Flame className="h-3.5 w-3.5 mr-1.5" />
              Hot
            </TabsTrigger>
            <TabsTrigger value="top" className="rounded-xl px-4 font-bold data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm flex-1 xl:flex-none">
              <Award className="h-3.5 w-3.5 mr-1.5" />
              Top
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="latest" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {renderContent(latestQuestions, loadingLatest)}
        </TabsContent>

        <TabsContent value="trending" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {renderContent(trendingQuestions, loadingTrending)}
        </TabsContent>

        <TabsContent value="hot" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {renderContent(hotQuestions, loadingHot)}
        </TabsContent>

        <TabsContent value="top" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {renderContent(topQuestions, loadingTop)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
