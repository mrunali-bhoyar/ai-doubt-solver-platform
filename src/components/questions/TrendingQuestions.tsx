"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Flame, TrendingUp, Users, Loader2, MessageCircle, Star, Award } from "lucide-react";
import Link from "next/link";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";

export function TrendingQuestions() {
  const db = useFirestore();

  // ALGORITHM: Sort by view count for high visibility content
  const trendingQuery = useMemoFirebase(() => {
    return query(collection(db, 'questions'), orderBy('viewCount', 'desc'), limit(4));
  }, [db]);

  // ALGORITHM: Sort by points for top reputation helpers
  const topHelpersQuery = useMemoFirebase(() => {
    return query(collection(db, 'users'), orderBy('points', 'desc'), limit(3));
  }, [db]);

  const { data: trending, isLoading: loadingTrending } = useCollection(trendingQuery);
  const { data: helpers, isLoading: loadingHelpers } = useCollection(topHelpersQuery);

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm rounded-3xl bg-white overflow-hidden">
        <CardHeader className="pb-2 bg-primary/5 border-b">
          <CardTitle className="text-sm font-headline font-bold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Trending Academic Doubts
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          {loadingTrending ? (
            <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-primary/30" /></div>
          ) : trending && trending.length > 0 ? trending.map((item, idx) => (
            <Link 
              key={item.id} 
              href={`/questions/${item.id}`} 
              className="block group border-b last:border-0 border-border/50 pb-3 last:pb-0"
            >
              <div className="flex gap-3">
                <span className="text-xs font-black text-primary/20 mt-0.5">{idx + 1}</span>
                <div className="space-y-1">
                  <p className="text-sm font-bold group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                    {item.title}
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-tighter text-muted-foreground">
                      <Flame className="h-2.5 w-2.5 text-orange-500" />
                      {item.viewCount || 0} Views
                    </div>
                    <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-tighter text-muted-foreground">
                      <MessageCircle className="h-2.5 w-2.5 text-blue-500" />
                      {item.answerCount || 0} Answers
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          )) : (
            <p className="text-xs text-muted-foreground italic text-center py-4">No trending questions yet.</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm rounded-3xl bg-white overflow-hidden">
        <CardHeader className="pb-2 bg-accent/5 border-b">
          <CardTitle className="text-sm font-headline font-bold flex items-center gap-2">
            <Star className="h-4 w-4 text-accent" />
            Elite Solvers
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          {loadingHelpers ? (
            <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-primary/30" /></div>
          ) : helpers && helpers.length > 0 ? helpers.map((user, idx) => (
            <div key={user.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar className="h-9 w-9 border border-border shadow-sm">
                    <AvatarImage src={user.photoURL} />
                    <AvatarFallback>{user.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className={`absolute -top-1 -right-1 h-4 w-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shadow-sm ${idx === 0 ? 'bg-yellow-500' : idx === 1 ? 'bg-slate-400' : 'bg-orange-400'}`}>
                    {idx + 1}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold leading-none mb-1">{user.name}</p>
                  <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-tight">{user.points?.toLocaleString() || 0} Rep Points</p>
                </div>
              </div>
              <Badge variant="outline" className="text-[8px] font-black h-5 uppercase tracking-widest px-1.5 border-primary/20 text-primary">
                {idx === 0 ? "Master" : idx === 1 ? "Expert" : "Helper"}
              </Badge>
            </div>
          )) : (
            <p className="text-xs text-muted-foreground italic text-center py-4">Finding top helpers...</p>
          )}
          <Link href="/leaderboard" className="block text-center text-[10px] font-black text-primary uppercase tracking-[0.2em] hover:opacity-70 mt-2 border-t pt-3">
            View Leaderboard
          </Link>
        </CardContent>
      </Card>
      
      <div className="p-6 rounded-[2rem] bg-gradient-to-br from-primary/5 to-accent/5 border border-primary/10 text-center relative overflow-hidden group">
        <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:rotate-12 transition-transform duration-500">
          <Award className="h-20 w-20 text-primary" />
        </div>
        <h4 className="text-sm font-headline font-bold mb-2">Build Your Academic Rank</h4>
        <p className="text-[10px] text-muted-foreground mb-4 leading-relaxed font-medium">
          Answer "Hot" questions to earn double reputation points and unlock AI badges.
        </p>
        <Link href="/unanswered">
          <Button className="w-full text-[10px] font-black uppercase tracking-widest rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
            Start Answering
          </Button>
        </Link>
      </div>
    </div>
  );
}
