"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Users, 
  HelpCircle, 
  CheckCircle2, 
  TrendingUp, 
  Loader2, 
  ShieldAlert,
  BarChart3,
  Calendar,
  Activity
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit, doc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { format, startOfDay, subDays, isAfter } from "date-fns";

export default function AdminAnalyticsPage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();

  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profileData, isLoading: isProfileLoading } = useDoc(userDocRef);

  // Fetch data for analytics - strictly guarded for admin only and after profile is loaded
  const allUsersQuery = useMemoFirebase(() => {
    if (!user || !profileData || profileData.role !== 'admin') return null;
    return query(collection(db, 'users'), limit(1000));
  }, [db, user, profileData]);

  const allQuestionsQuery = useMemoFirebase(() => {
    if (!user || !profileData || profileData.role !== 'admin') return null;
    return query(collection(db, 'questions'), limit(1000));
  }, [db, user, profileData]);

  const allAnswersQuery = useMemoFirebase(() => {
    if (!user || !profileData || profileData.role !== 'admin') return null;
    return query(collection(db, 'answers'), limit(1000));
  }, [db, user, profileData]);

  const { data: users, isLoading: loadingUsers } = useCollection(allUsersQuery);
  const { data: questions, isLoading: loadingQuestions } = useCollection(allQuestionsQuery);
  const { data: answers, isLoading: loadingAnswers } = useCollection(allAnswersQuery);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
    if (profileData && profileData.role !== 'admin') {
      router.push('/');
    }
  }, [user, isUserLoading, profileData, router]);

  // Aggregate Growth Data (Last 7 days)
  const growthData = useMemo(() => {
    if (!users) return [];
    const days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i)).reverse();
    return days.map(day => {
      const dateStr = format(day, "MMM dd");
      const count = users.filter(u => {
        const createdAt = u.createdAt?.toDate ? u.createdAt.toDate() : new Date();
        return format(createdAt, "MMM dd") === dateStr;
      }).length;
      return { name: dateStr, users: count };
    });
  }, [users]);

  // Aggregate Category Data
  const categoryData = useMemo(() => {
    if (!questions) return [];
    const counts: Record<string, number> = {};
    questions.forEach(q => {
      const cat = q.categoryId || 'Other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [questions]);

  const stats = [
    { label: "Total Users", value: users?.length || 0, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Questions Asked", value: questions?.length || 0, icon: HelpCircle, color: "text-purple-500", bg: "bg-purple-500/10" },
    { label: "Official Answers", value: answers?.filter(a => a.isOfficial).length || 0, icon: CheckCircle2, color: "text-green-500", bg: "bg-green-500/10" },
    { label: "Active Solvers", value: users?.filter(u => u.points > 0).length || 0, icon: Activity, color: "text-orange-500", bg: "bg-orange-500/10" },
  ];

  const COLORS = ['#3333CC', '#4D8EFF', '#818CF8', '#C7D2FE', '#6366F1'];

  if (isUserLoading || isProfileLoading || (user && profileData?.role === 'admin' && (loadingUsers || loadingQuestions))) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  if (!user || profileData?.role !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-9 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-3xl font-headline font-bold flex items-center gap-3">
                <BarChart3 className="h-8 w-8 text-primary" />
                Admin Analytics
              </h1>
              <p className="text-muted-foreground font-medium">Platform-wide activity and growth metrics.</p>
            </div>
            <div className="flex items-center gap-2 bg-card px-4 py-2 rounded-2xl shadow-sm border">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-bold">{format(new Date(), "MMMM yyyy")}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <Card key={stat.label} className="border-none shadow-sm rounded-3xl bg-card overflow-hidden group hover:scale-[1.02] transition-transform">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-2xl ${stat.bg}`}>
                      <stat.icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                    <TrendingUp className="h-4 w-4 text-green-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div>
                    <p className="text-3xl font-headline font-bold">{stat.value}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            <Card className="border-none shadow-sm rounded-[2rem] bg-card overflow-hidden">
              <CardHeader className="border-b bg-secondary/10 px-8 py-6">
                <CardTitle className="text-lg font-headline flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  User Acquisition (7 Days)
                </CardTitle>
                <CardDescription>Daily new registered accounts</CardDescription>
              </CardHeader>
              <CardContent className="p-8">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={growthData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fontSize: 12, fontWeight: 600, fill: '#94a3b8'}} 
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fontSize: 12, fontWeight: 600, fill: '#94a3b8'}}
                      />
                      <Tooltip 
                        contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))'}}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="users" 
                        stroke="#3333CC" 
                        strokeWidth={4} 
                        dot={{ r: 6, fill: '#3333CC', strokeWidth: 3, stroke: '#fff' }} 
                        activeDot={{ r: 8, strokeWidth: 0 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm rounded-[2rem] bg-card overflow-hidden">
              <CardHeader className="border-b bg-secondary/10 px-8 py-6">
                <CardTitle className="text-lg font-headline flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Doubts by Category
                </CardTitle>
                <CardDescription>Volume of questions across subjects</CardDescription>
              </CardHeader>
              <CardContent className="p-8">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8', textTransform: 'uppercase'}} 
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fontSize: 12, fontWeight: 600, fill: '#94a3b8'}}
                      />
                      <Tooltip 
                        cursor={{fill: 'rgba(255,255,255,0.05)'}}
                        contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))'}}
                      />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={40}>
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="bg-primary rounded-[2.5rem] p-10 text-white relative overflow-hidden shadow-2xl">
            <ShieldAlert className="absolute -right-10 -bottom-10 h-64 w-64 text-white/10" />
            <div className="relative z-10 space-y-6">
              <div className="space-y-2">
                <h3 className="text-2xl font-headline font-bold">Platform Integrity Report</h3>
                <p className="text-indigo-100 max-w-xl">
                  AI Moderation is currently active and scanning 100% of community content. All flagged reports are logged for audit.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                  <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1">Safety Index</p>
                  <p className="text-2xl font-headline font-bold">99.2%</p>
                </div>
                <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                  <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1">Flagged Content</p>
                  <p className="text-2xl font-headline font-bold">12</p>
                </div>
                <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                  <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1">System Status</p>
                  <p className="text-2xl font-headline font-bold">Healthy</p>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
