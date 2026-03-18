"use client";

import { 
  LayoutDashboard, 
  Trophy, 
  BookOpen, 
  Zap,
  Code,
  FlaskConical,
  Calculator,
  Languages,
  HelpCircle,
  GraduationCap,
  ShieldCheck,
  Star,
  Users,
  ChevronRight,
  MessageCircle,
  Calendar,
  BarChart3,
  Settings,
  Flame,
  ShieldAlert,
  BrainCircuit
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection } from "@/firebase";
import { doc, query, collection, where, limit } from "firebase/firestore";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

const navItems = [
  { icon: LayoutDashboard, label: "Feed", href: "/" },
  { icon: BrainCircuit, label: "AI Study Buddy", href: "/ai-study-buddy", badge: "NEW" },
  { icon: MessageCircle, label: "Discussions", href: "/chat" },
  { icon: Calendar, label: "Study Planner", href: "/study-planner" },
  { icon: HelpCircle, label: "Unanswered", href: "/unanswered" },
  { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
  { icon: Users, label: "Groups", href: "/groups" },
];

const categories = [
  { icon: Calculator, label: "Mathematics", href: "/categories/math" },
  { icon: FlaskConical, label: "Science", href: "/categories/science" },
  { icon: Code, label: "Programming", href: "/categories/programming" },
  { icon: Languages, label: "Languages", href: "/categories/languages" },
  { icon: BookOpen, label: "Literature", href: "/categories/literature" },
];

export function Sidebar() {
  const { user } = useUser();
  const db = useFirestore();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profileData } = useDoc(userDocRef);

  const groupsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, 'groups'), where('memberIds', 'array-contains', user.uid), limit(5));
  }, [db, user]);

  const { data: myGroups } = useCollection(groupsQuery);

  const points = profileData?.points || 0;
  const isTeacher = profileData?.role === 'teacher';
  const isAdmin = profileData?.role === 'admin';
  
  const level = points > 1000 ? 5 : points > 500 ? 4 : points > 200 ? 3 : points > 50 ? 2 : 1;
  const rankNames = isTeacher 
    ? ["Educator", "Verified Teacher", "Expert Tutor", "Master Educator", "Academy Lead"]
    : isAdmin 
    ? ["Platform Admin", "System Admin", "Master Admin", "Lead Admin", "Root Admin"]
    : ["Novice", "Learner", "Helper", "Expert Solver", "Master Solver"];
  const currentRank = rankNames[level - 1];
  
  const nextLevelPoints = level === 1 ? 50 : level === 2 ? 200 : level === 3 ? 500 : level === 4 ? 1000 : points;
  const progress = Math.min((points / (nextLevelPoints || 1)) * 100, 100);

  if (!mounted) {
    return <div className="animate-pulse space-y-8">
      <div className="h-40 bg-secondary/20 rounded-[2rem]" />
      <div className="h-64 bg-secondary/20 rounded-[2rem]" />
    </div>;
  }

  return (
    <div className="space-y-8">
      {/* Platform Administration Toolset */}
      {isAdmin && (
        <div className="space-y-2">
          <p className="px-4 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 mb-2 flex items-center gap-2">
            <ShieldAlert className="h-3 w-3" />
            Admin Command
          </p>
          <nav className="space-y-1">
            <Link
              href="/admin/analytics"
              className={`flex items-center justify-between px-4 py-3 text-sm font-bold rounded-2xl transition-all border-2 ${
                pathname === "/admin/analytics" 
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-200' 
                  : 'bg-indigo-50 border-indigo-100 text-indigo-700 hover:bg-indigo-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <BarChart3 className="h-4 w-4" />
                <span>Global Analytics</span>
              </div>
              <ChevronRight className="h-3 w-3" />
            </Link>
          </nav>
        </div>
      )}

      {/* Educator Toolset */}
      {isTeacher && (
        <div className="space-y-2">
          <p className="px-4 text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-2 flex items-center gap-2">
            <ShieldCheck className="h-3 w-3" />
            Educator Tools
          </p>
          <nav className="space-y-1">
            <Link
              href="/teacher-hub"
              className={`flex items-center justify-between px-4 py-3 text-sm font-bold rounded-2xl transition-all border-2 ${
                pathname === "/teacher-hub" 
                  ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' 
                  : 'bg-primary/5 border-primary/10 text-primary hover:bg-primary/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <GraduationCap className="h-4 w-4" />
                <span>Teacher Hub</span>
              </div>
              <Star className="h-3 w-3 fill-current text-yellow-500" />
            </Link>
          </nav>
        </div>
      )}

      <nav className="space-y-1">
        <p className="px-4 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-2">Main Navigation</p>
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`flex items-center justify-between px-4 py-3.5 text-sm font-bold rounded-2xl transition-all group shadow-none hover:shadow-sm ${
              pathname === item.href ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'hover:bg-white hover:text-primary'
            }`}
          >
            <div className="flex items-center gap-3">
              <item.icon className={`h-5 w-5 ${pathname === item.href ? 'text-white' : 'text-muted-foreground group-hover:text-primary'}`} />
              <span>{item.label}</span>
            </div>
            {item.badge && (
              <Badge className="bg-accent text-[8px] h-4 px-1.5 border-none font-black animate-pulse">{item.badge}</Badge>
            )}
          </Link>
        ))}
      </nav>

      {user && profileData && (
        <div className="px-4">
          <div className="flex items-center justify-between p-4 bg-orange-50 dark:bg-orange-950/20 rounded-2xl border border-orange-100 dark:border-orange-900/30">
            <div className="flex items-center gap-3">
              <div className="bg-white dark:bg-orange-900/40 p-2 rounded-xl shadow-sm">
                <Flame className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-orange-600 dark:text-orange-400">Streak</p>
                <p className="text-xl font-headline font-bold text-orange-700 dark:text-orange-300">{profileData.loginStreak || 0} Days</p>
              </div>
            </div>
            {profileData.loginStreak >= 7 && <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
          </div>
        </div>
      )}

      {user && myGroups && myGroups.length > 0 && (
        <div className="space-y-4">
          <h3 className="px-4 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            My Groups
          </h3>
          <nav className="space-y-1">
            {myGroups.map((group) => (
              <Link
                key={group.id}
                href={`/groups/${group.id}`}
                className={`flex items-center justify-between px-4 py-3 text-sm font-medium rounded-2xl transition-all hover:bg-white hover:text-primary group ${
                  pathname === `/groups/${group.id}` ? 'bg-white text-primary shadow-sm' : ''
                }`}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="h-6 w-6 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Users className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <span className="truncate">{group.name}</span>
                </div>
                <ChevronRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            ))}
          </nav>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="px-4 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          Categories
        </h3>
        <nav className="space-y-1">
          {categories.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-2xl transition-all hover:bg-white hover:text-primary group ${
                pathname === item.href ? 'bg-white text-primary shadow-sm' : ''
              }`}
            >
              <item.icon className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>

      <Card className="border-none shadow-xl bg-gradient-to-br from-primary to-accent text-primary-foreground overflow-hidden relative rounded-[2rem]">
        <Zap className="absolute -right-4 -bottom-4 h-24 w-24 text-white/10 rotate-12" />
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-widest opacity-80">
            {isAdmin ? "Admin Authority" : isTeacher ? "Academic Authority" : "Reputation Level"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {user ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-lg font-headline font-bold flex items-center gap-2">
                    {(isTeacher || isAdmin) && <GraduationCap className="h-4 w-4" />}
                    {currentRank}
                  </span>
                  {(isTeacher || isAdmin) && <span className="text-[10px] font-bold opacity-80 uppercase tracking-tighter">Verified Official</span>}
                </div>
                <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">Lvl {level}</span>
              </div>
              <div className="relative">
                <Progress value={progress} className="h-2 bg-white/20" />
              </div>
              <p className="text-[10px] text-white/80 font-medium italic leading-tight">
                {level < 5 ? `Next Milestone: ${nextLevelPoints} pts` : 'Max Academic Rank Achieved!'}
              </p>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-xs font-medium opacity-80 mb-4">Sign in to track your reputation</p>
              <Button asChild variant="secondary" className="w-full rounded-xl bg-white/20 border-none text-white hover:bg-white/30 font-bold">
                <Link href="/login">Sign In</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
