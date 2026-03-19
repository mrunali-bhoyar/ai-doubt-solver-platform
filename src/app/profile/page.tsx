"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, query, where, doc } from "firebase/firestore";
import { 
  Settings, 
  Calendar, 
  Mail, 
  Star, 
  Trophy, 
  Award, 
  CheckCircle2, 
  BrainCircuit,
  MessageSquare,
  ThumbsUp,
  Loader2,
  Sparkles,
  TrendingUp,
  Target,
  Lightbulb,
  Flame,
  Zap,
  Info
} from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { generateLearningSuggestions } from "@/ai/flows/generate-learning-suggestions-flow";

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const [learningInsights, setLearningInsights] = useState<any>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profileData, isLoading: isProfileLoading } = useDoc(userDocRef);

  const questionsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, 'questions'), where('userId', '==', user.uid));
  }, [db, user]);

  const answersQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, 'answers'), where('userId', '==', user.uid));
  }, [db, user]);

  const { data: myQuestions } = useCollection(questionsQuery);
  const { data: myAnswers } = useCollection(answersQuery);

  // Compute aggregated stats for AI
  const stats = useMemo(() => {
    if (!myQuestions) return null;
    const catMap: Record<string, number> = {};
    myQuestions.forEach(q => {
      catMap[q.categoryId] = (catMap[q.categoryId] || 0) + 1;
    });
    
    return {
      userName: profileData?.name || "Student",
      points: profileData?.points || 0,
      questionsAsked: Object.entries(catMap).map(([category, count]) => ({ category, count })),
      answersGiven: myAnswers?.length || 0,
      unsolvedQuestionsCount: myQuestions.filter(q => !q.isSolved).length,
    };
  }, [myQuestions, myAnswers, profileData]);

  // Fetch AI Insights
  useEffect(() => {
    const fetchInsights = async () => {
      if (stats && stats.questionsAsked.length > 0 && !learningInsights && !loadingInsights) {
        setLoadingInsights(true);
        try {
          const result = await generateLearningSuggestions(stats);
          setLearningInsights(result);
        } catch (error) {
          console.error("Failed to fetch learning insights", error);
        } finally {
          setLoadingInsights(false);
        }
      }
    };
    fetchInsights();
  }, [stats, learningInsights, loadingInsights]);

  const totalUpvotes = useMemo(() => {
    const qVotes = myQuestions?.reduce((acc, q) => acc + (q.upvoteCount || 0), 0) || 0;
    const aVotes = myAnswers?.reduce((acc, a) => acc + (a.upvoteCount || 0), 0) || 0;
    return qVotes + aVotes;
  }, [myQuestions, myAnswers]);

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !profileData) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-8">
          <Card className="p-8 text-center space-y-4 max-w-md w-full bg-card">
            <h2 className="text-2xl font-bold">Access Denied</h2>
            <p className="text-muted-foreground">Please sign in to view your profile and learning dashboard.</p>
            <Button asChild className="w-full rounded-xl"><a href="/login">Sign In</a></Button>
          </Card>
        </div>
      </div>
    );
  }

  const userStats = [
    { label: "Questions Asked", value: myQuestions?.length || 0, icon: MessageSquare },
    { label: "Answers Given", value: myAnswers?.length || 0, icon: CheckCircle2 },
    { label: "Upvotes Received", value: totalUpvotes, icon: ThumbsUp },
    { label: "Current Points", value: profileData.points || 0, icon: Award },
  ];

  const badges = [
    { name: "Top Contributor", icon: Trophy, color: "text-yellow-500", bg: "bg-yellow-50 dark:bg-yellow-900/20" },
    { name: "AI Explorer", icon: BrainCircuit, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20" },
    { name: "Consistent Helper", icon: Star, color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-900/20" },
    { name: "Verified Solver", icon: CheckCircle2, color: "text-green-500", bg: "bg-green-50 dark:bg-green-900/20" },
  ];

  const points = profileData.points || 0;
  const level = points > 1000 ? 5 : points > 500 ? 4 : points > 200 ? 3 : points > 50 ? 2 : 1;
  const nextLevelPoints = level === 1 ? 50 : level === 2 ? 200 : level === 3 ? 500 : level === 4 ? 1000 : points;
  const progress = Math.min((points / (nextLevelPoints || 1)) * 100, 100);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-9 space-y-8">
          {/* Hero Header */}
          <Card className="border-none shadow-sm overflow-hidden rounded-3xl bg-card">
            <div className="h-32 bg-gradient-to-r from-primary to-accent relative">
              <Button variant="outline" size="icon" className="absolute top-4 right-4 bg-white/20 backdrop-blur-md border-white/30 text-white hover:bg-white/30 rounded-full">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
            <CardContent className="px-8 pb-8 -mt-12 relative">
              <div className="flex flex-col md:flex-row gap-6 items-end justify-between">
                <div className="flex flex-col md:flex-row gap-6 items-end">
                  <Avatar className="h-24 w-24 border-4 border-card shadow-xl">
                    <AvatarImage src={profileData.photoURL || ''} />
                    <AvatarFallback>{profileData.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <div className="pb-2 space-y-1">
                    <h1 className="text-3xl font-headline font-bold">{profileData.name}</h1>
                    <div className="flex flex-wrap gap-4 text-xs font-medium text-muted-foreground">
                      <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {profileData.email}</span>
                      <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Joined {profileData.createdAt?.toDate ? profileData.createdAt.toDate().toLocaleDateString() : 'Recently'}</span>
                    </div>
                  </div>
                </div>
                <div className="pb-2 flex gap-3">
                  <div className="flex flex-col items-center bg-orange-50 dark:bg-orange-950/20 px-4 py-2 rounded-2xl border border-orange-100 dark:border-orange-900/30">
                    <div className="flex items-center gap-2 text-orange-600">
                      <Flame className="h-4 w-4" />
                      <span className="text-lg font-bold">{profileData.loginStreak || 0}</span>
                    </div>
                    <span className="text-[8px] font-black uppercase text-orange-500">Day Login Streak</span>
                  </div>
                  <div className="flex flex-col items-center bg-blue-50 dark:bg-blue-950/20 px-4 py-2 rounded-2xl border border-blue-100 dark:border-blue-900/30">
                    <div className="flex items-center gap-2 text-blue-600">
                      <Zap className="h-4 w-4" />
                      <span className="text-lg font-bold">{profileData.questionStreak || 0}</span>
                    </div>
                    <span className="text-[8px] font-black uppercase text-blue-500">Question Streak</span>
                  </div>
                </div>
              </div>

              {/* Quick Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12">
                {userStats.map((stat) => (
                  <div key={stat.label} className="bg-secondary/20 p-4 rounded-2xl space-y-2 border border-border/50 transition-transform hover:scale-[1.02]">
                    <div className="p-2 bg-card rounded-xl w-fit shadow-sm">
                      <stat.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-headline font-bold">{stat.value}</p>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{stat.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Learning Insights Dashboard */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            <div className="xl:col-span-2 space-y-8">
              <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-card">
                <CardHeader className="bg-primary/5 p-8 border-b">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-headline flex items-center gap-3 text-primary">
                      <Target className="h-7 w-7" />
                      Learning Insights
                    </CardTitle>
                    {loadingInsights && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
                  </div>
                </CardHeader>
                <CardContent className="p-8 space-y-8">
                  {loadingInsights ? (
                    <div className="py-12 text-center space-y-4">
                      <BrainCircuit className="h-12 w-12 text-primary/20 mx-auto animate-pulse" />
                      <p className="text-sm font-medium text-muted-foreground">AI is analyzing your academic performance...</p>
                    </div>
                  ) : learningInsights ? (
                    typeof learningInsights === 'string' ? (
                      <div className="bg-primary/5 p-8 rounded-[2rem] border-2 border-dashed border-primary/10 flex gap-6 items-center animate-in fade-in">
                        <div className="bg-primary/10 p-4 rounded-2xl shrink-0">
                          <Info className="h-8 w-8 text-primary" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-primary">Academic Guidance</h4>
                          <p className="text-sm text-muted-foreground leading-relaxed italic">"{learningInsights}"</p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-8 animate-in fade-in duration-700">
                        <div className="bg-accent/5 p-6 rounded-3xl border border-accent/10 flex gap-4 items-start">
                          <div className="bg-accent/10 p-3 rounded-2xl">
                            <Lightbulb className="h-6 w-6 text-accent" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="font-bold text-accent">Recommended Focus: {learningInsights.focusArea}</h4>
                            <p className="text-sm text-muted-foreground italic">"{learningInsights.motivationMessage}"</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <h5 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                              <TrendingUp className="h-3 w-3" />
                              Actionable Suggestions
                            </h5>
                            <div className="space-y-3">
                              {learningInsights.suggestions && learningInsights.suggestions.map((s: string, i: number) => (
                                <div key={i} className="flex gap-3 text-sm p-3 bg-secondary/10 rounded-xl">
                                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                                  <span className="font-medium">{s}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-4">
                            <h5 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                              <Star className="h-3 w-3" />
                              Core Strengths
                            </h5>
                            <div className="flex flex-wrap gap-2">
                              {learningInsights.strengths && learningInsights.strengths.map((strength: string, i: number) => (
                                <Badge key={i} className="bg-primary/10 text-primary hover:bg-primary/20 px-4 py-1.5 rounded-full text-xs border-none font-bold">
                                  {strength}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="py-12 text-center border-2 border-dashed rounded-3xl space-y-4">
                      <Target className="h-12 w-12 text-muted-foreground/20 mx-auto" />
                      <div className="space-y-1">
                        <p className="font-bold">Not enough data yet</p>
                        <p className="text-xs text-muted-foreground">Ask more doubts to unlock personalized AI learning insights.</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Subject Mastery / Activity */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card className="border-none shadow-sm rounded-3xl bg-card">
                  <CardHeader>
                    <CardTitle className="text-lg font-headline">Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {myQuestions && myQuestions.length > 0 ? myQuestions.slice(0, 5).map(q => (
                      <div key={q.id} className="flex items-center justify-between p-3 bg-secondary/10 rounded-2xl hover:bg-secondary/20 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 bg-card rounded-lg flex items-center justify-center shadow-sm">
                            <MessageSquare className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="text-xs font-bold line-clamp-1">{q.title}</p>
                            <p className="text-[10px] text-muted-foreground uppercase">{q.categoryId}</p>
                          </div>
                        </div>
                        {q.isSolved && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                      </div>
                    )) : (
                      <p className="text-xs text-muted-foreground text-center py-8">No questions asked yet.</p>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-3xl bg-card">
                  <CardHeader>
                    <CardTitle className="text-lg font-headline">Academic Reputation</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm font-bold">
                        <span>Lvl {level} {level >= 4 ? 'Expert' : 'Learner'}</span>
                        <span className="text-primary">{points} pts</span>
                      </div>
                      <Progress value={progress} className="h-3 rounded-full" />
                      <p className="text-[10px] text-muted-foreground text-center">
                        {level < 5 ? `Earn ${nextLevelPoints - points} more pts for Level ${level + 1}` : 'Maximum Level Reached!'}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-4">
                      {badges.slice(0, level).map((badge) => (
                        <div key={badge.name} className={`${badge.bg} p-3 rounded-xl flex items-center gap-3 border border-transparent hover:border-border transition-colors group`}>
                          <div className={`p-2 bg-card rounded-lg shadow-sm group-hover:scale-110 transition-transform`}>
                            <badge.icon className={`h-4 w-4 ${badge.color}`} />
                          </div>
                          <span className="text-[10px] font-bold">{badge.name}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Sidebar Stats */}
            <div className="space-y-8">
              <Card className="border-none shadow-xl bg-gradient-to-br from-primary to-accent text-white rounded-[2.5rem] overflow-hidden relative">
                <BrainCircuit className="absolute -right-4 -bottom-4 h-32 w-32 text-white/10" />
                <CardHeader>
                  <CardTitle className="text-xs font-bold uppercase tracking-widest opacity-80">Community Impact</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="text-center py-4">
                    <p className="text-5xl font-headline font-bold mb-1">{(myAnswers?.length || 0)}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Doubts Solved</p>
                  </div>
                  <div className="space-y-4 pt-4 border-t border-white/10">
                    <div className="flex items-center justify-between text-xs">
                      <span className="opacity-80">Upvote Rate</span>
                      <span className="font-bold">+{totalUpvotes}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="opacity-80">Helpfulness Rank</span>
                      <span className="font-bold">Top 15%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm rounded-3xl bg-card">
                <CardHeader>
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Expertise Areas</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {stats && stats.questionsAsked.length > 0 ? stats.questionsAsked.sort((a, b) => b.count - a.count).map(s => (
                    <div key={s.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-tight">
                        <span>{s.category}</span>
                        <span className="text-muted-foreground">{s.count} Doubts</span>
                      </div>
                      <Progress value={(s.count / (myQuestions?.length || 1)) * 100} className="h-1.5 bg-secondary" />
                    </div>
                  )) : (
                    <p className="text-xs text-muted-foreground text-center py-4 italic">Categorizing your data...</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
