"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent } from "@/components/ui/card";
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
  Loader2
} from "lucide-react";
import { useMemo } from "react";

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();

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

  // Calculate total upvotes received
  const totalUpvotes = useMemo(() => {
    const qVotes = myQuestions?.reduce((acc, q) => acc + (q.upvoteCount || 0), 0) || 0;
    const aVotes = myAnswers?.reduce((acc, a) => acc + (a.upvoteCount || 0), 0) || 0;
    return qVotes + aVotes;
  }, [myQuestions, myAnswers]);

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !profileData) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-8">
          <Card className="p-8 text-center space-y-4">
            <h2 className="text-2xl font-bold">Access Denied</h2>
            <p className="text-muted-foreground">Please sign in to view your profile.</p>
            <Button asChild><a href="/login">Sign In</a></Button>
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
    { name: "Top Contributor", icon: Trophy, color: "text-yellow-500", bg: "bg-yellow-50" },
    { name: "AI Explorer", icon: BrainCircuit, color: "text-blue-500", bg: "bg-blue-50" },
    { name: "Consistent Helper", icon: Star, color: "text-purple-500", bg: "bg-purple-50" },
    { name: "Verified Solver", icon: CheckCircle2, color: "text-green-500", bg: "bg-green-50" },
  ];

  const points = profileData.points || 0;
  const level = points > 1000 ? 5 : points > 500 ? 4 : points > 200 ? 3 : points > 50 ? 2 : 1;
  const nextLevelPoints = level === 1 ? 50 : level === 2 ? 200 : level === 3 ? 500 : level === 4 ? 1000 : points;
  const progress = Math.min((points / (nextLevelPoints || 1)) * 100, 100);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-9 space-y-8">
          <Card className="border-none shadow-sm overflow-hidden rounded-3xl">
            <div className="h-32 bg-gradient-to-r from-primary to-accent relative">
              <Button variant="outline" size="icon" className="absolute top-4 right-4 bg-white/20 backdrop-blur-md border-white/30 text-white hover:bg-white/30 rounded-full">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
            <CardContent className="px-8 pb-8 -mt-12 relative">
              <div className="flex flex-col md:flex-row gap-6 items-end justify-between">
                <div className="flex flex-col md:flex-row gap-6 items-end">
                  <Avatar className="h-24 w-24 border-4 border-white shadow-xl">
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
                <div className="pb-2">
                  <Button className="rounded-full px-8">Edit Profile</Button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12">
                {userStats.map((stat) => (
                  <div key={stat.label} className="bg-secondary/20 p-4 rounded-2xl space-y-2 border border-border/50">
                    <div className="p-2 bg-white rounded-xl w-fit shadow-sm">
                      <stat.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-headline font-bold">{stat.value}</p>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{stat.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
                <div className="space-y-6">
                  <h3 className="text-xl font-headline font-bold">Reputation Journey</h3>
                  <div className="bg-white border rounded-2xl p-6 space-y-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm font-bold">
                        <span>Current Points: {points}</span>
                        <span className="text-primary">Level {level} {level >= 4 ? 'Expert' : 'Learner'}</span>
                      </div>
                      <Progress value={progress} className="h-3 rounded-full" />
                      {level < 5 && (
                        <p className="text-xs text-muted-foreground text-center">
                          Earn {nextLevelPoints - points} more points to reach <strong>Level {level + 1}</strong> status.
                        </p>
                      )}
                    </div>
                    <div className="pt-4 border-t space-y-4">
                       <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Badges Earned</h4>
                       <div className="grid grid-cols-2 gap-3">
                         {badges.slice(0, level).map((badge) => (
                           <div key={badge.name} className={`${badge.bg} p-3 rounded-xl flex items-center gap-3 border border-transparent hover:border-border transition-colors group cursor-default`}>
                             <div className={`p-2 bg-white rounded-lg shadow-sm group-hover:scale-110 transition-transform`}>
                               <badge.icon className={`h-4 w-4 ${badge.color}`} />
                             </div>
                             <span className="text-[11px] font-bold text-slate-700">{badge.name}</span>
                           </div>
                         ))}
                       </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-xl font-headline font-bold">About Me</h3>
                  <div className="bg-white border rounded-2xl p-6 h-full">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Contributing to the community by solving doubts and sharing knowledge. Every doubt solved is a step closer to mastery!
                    </p>
                    <div className="mt-8 space-y-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Recent Activity</h4>
                      <div className="space-y-2">
                        {myQuestions?.slice(0, 3).map(q => (
                          <div key={q.id} className="text-xs p-2 bg-secondary/10 rounded-lg line-clamp-1 border border-transparent hover:border-border transition-colors">
                            Asked: {q.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
