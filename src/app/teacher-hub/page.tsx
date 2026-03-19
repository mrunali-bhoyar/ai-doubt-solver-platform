"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ShieldCheck, 
  Users, 
  Award, 
  CheckCircle2, 
  TrendingUp, 
  HelpCircle,
  MessageSquare,
  Loader2,
  Sparkles,
  AlertCircle
} from "lucide-react";
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, query, where, orderBy, limit, doc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function TeacherHubPage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();

  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profileData, isLoading: isProfileLoading } = useDoc(userDocRef);

  // Get questions with answers but not solved/verified (Teacher's review queue)
  const reviewQueueQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'questions'),
      where('isSolved', '==', false),
      orderBy('answerCount', 'desc'),
      limit(10)
    );
  }, [db]);

  const { data: reviewQueue, isLoading: isLoadingQueue, error: queueError } = useCollection(reviewQueueQuery);

  // Get teacher's own activity
  const myOfficialAnswersQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(db, 'answers'),
      where('userId', '==', user.uid),
      where('isOfficial', '==', true)
    );
  }, [db, user]);

  const { data: myAnswers } = useCollection(myOfficialAnswersQuery);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
    if (profileData && profileData.role !== 'teacher') {
      router.push('/');
    }
  }, [user, isUserLoading, profileData, router]);

  if (isUserLoading || isProfileLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>;
  }

  const teacherStats = [
    { label: "Verifications", value: profileData?.points ? Math.floor(profileData.points / 15) : 0, icon: ShieldCheck, color: "text-blue-500" },
    { label: "Official Solutions", value: myAnswers?.length || 0, icon: Award, color: "text-purple-500" },
    { label: "Total Authority", value: profileData?.points || 0, icon: TrendingUp, color: "text-primary" },
    { label: "Students Helped", value: "150+", icon: Users, color: "text-green-500" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5FB]">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-9 space-y-8">
          {/* Teacher Hero */}
          <div className="bg-gradient-to-br from-primary to-indigo-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden shadow-2xl">
             <ShieldCheck className="absolute -right-10 -bottom-10 h-64 w-64 text-white/10" />
             <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="space-y-4 text-center md:text-left">
                   <div className="flex items-center justify-center md:justify-start gap-2 bg-white/20 backdrop-blur-md w-fit px-4 py-1.5 rounded-full border border-white/30 mx-auto md:mx-0">
                      <Sparkles className="h-4 w-4" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Educator Portal</span>
                   </div>
                   <h1 className="text-4xl font-headline font-bold leading-tight">Welcome, Educator {profileData?.name}</h1>
                   <p className="text-white/80 max-w-lg">
                     Your expertise drives student success. Verify community solutions and provide official answers to help maintain high academic standards.
                   </p>
                </div>
                <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
                   {teacherStats.slice(0, 2).map(stat => (
                      <div key={stat.label} className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20 text-center">
                         <stat.icon className="h-6 w-6 mx-auto mb-2" />
                         <p className="text-3xl font-headline font-bold">{stat.value}</p>
                         <p className="text-[10px] uppercase font-bold tracking-tight opacity-70">{stat.label}</p>
                      </div>
                   ))}
                </div>
             </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
             <div className="xl:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                   <div className="space-y-1">
                      <h2 className="text-2xl font-headline font-bold">Review Queue</h2>
                      <p className="text-sm text-muted-foreground">Community doubts that need expert verification.</p>
                   </div>
                   <Badge className="bg-primary/10 text-primary border-none font-bold">+15 Pts per Verification</Badge>
                </div>

                <div className="space-y-4">
                   {isLoadingQueue ? (
                      <div className="flex justify-center py-20"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>
                   ) : queueError ? (
                      <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-destructive/20 text-destructive p-8 space-y-2">
                         <AlertCircle className="h-10 w-10 mx-auto opacity-50" />
                         <h3 className="font-headline font-bold">Queue Optimization Required</h3>
                         <p className="text-xs italic opacity-70">A composite index is building to enable smart review prioritization.</p>
                      </div>
                   ) : reviewQueue && reviewQueue.length > 0 ? (
                      reviewQueue.map(q => <QuestionCard key={q.id} question={q} />)
                   ) : (
                      <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed">
                         <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                         <h3 className="text-xl font-headline font-bold">Queue is Clean!</h3>
                         <p className="text-muted-foreground">No questions currently need expert review.</p>
                      </div>
                   )}
                </div>
             </div>

             <div className="space-y-8">
                <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                   <CardHeader className="border-b bg-secondary/10">
                      <CardTitle className="text-sm font-bold uppercase tracking-widest flex items-center gap-2">
                         <Award className="h-4 w-4 text-primary" />
                         Authority Rank
                      </CardTitle>
                   </CardHeader>
                   <CardContent className="p-6 space-y-6">
                      <div className="flex items-center gap-4">
                         <div className="h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center">
                            <ShieldCheck className="h-8 w-8 text-primary" />
                         </div>
                         <div>
                            <p className="text-xl font-headline font-bold">Verified Expert</p>
                            <p className="text-xs text-muted-foreground">Level 4 Educator Status</p>
                         </div>
                      </div>
                      <div className="space-y-4 pt-4 border-t">
                         <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-muted-foreground uppercase tracking-tight">Verified Answers</span>
                            <span className="text-primary">{teacherStats[0].value}</span>
                         </div>
                         <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-muted-foreground uppercase tracking-tight">Community Trust</span>
                            <span className="text-green-600">98% Positive</span>
                         </div>
                      </div>
                   </CardContent>
                </Card>

                <div className="p-8 rounded-[2rem] bg-indigo-50 border-2 border-dashed border-indigo-200 text-center space-y-4">
                   <div className="h-12 w-12 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                      <MessageSquare className="h-6 w-6 text-indigo-600" />
                   </div>
                   <div className="space-y-1">
                      <h4 className="font-bold text-indigo-900">Education Leader</h4>
                      <p className="text-xs text-indigo-700 leading-relaxed">
                        Teachers who verify 50+ answers become "School Academy Leads" and unlock private collaboration rooms.
                      </p>
                   </div>
                   <Button variant="outline" className="w-full rounded-xl border-indigo-200 text-indigo-700 hover:bg-indigo-100">
                     View Benefits
                   </Button>
                </div>
             </div>
          </div>
        </main>
      </div>
    </div>
  );
}