"use client";

import { 
  LayoutDashboard, 
  MessageSquare, 
  History, 
  Trophy, 
  BookOpen, 
  Zap,
  Code,
  FlaskConical,
  Calculator,
  Languages,
  HelpCircle,
  Loader2
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";

const navItems = [
  { icon: LayoutDashboard, label: "Feed", href: "/" },
  { icon: HelpCircle, label: "Unanswered", href: "/unanswered" },
  { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
  { icon: History, label: "My Activity", href: "/profile" },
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
  
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profileData } = useDoc(userDocRef);

  const points = profileData?.points || 0;
  const level = points > 1000 ? 5 : points > 500 ? 4 : points > 200 ? 3 : points > 50 ? 2 : 1;
  const rankNames = ["Novice", "Learner", "Helper", "Expert Solver", "Master Solver"];
  const currentRank = rankNames[level - 1];
  
  const nextLevelPoints = level === 1 ? 50 : level === 2 ? 200 : level === 3 ? 500 : level === 4 ? 1000 : points;
  const progress = Math.min((points / nextLevelPoints) * 100, 100);

  return (
    <div className="space-y-8">
      <nav className="space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="flex items-center justify-between px-4 py-3.5 text-sm font-bold rounded-2xl transition-all hover:bg-white hover:text-primary group shadow-none hover:shadow-sm"
          >
            <div className="flex items-center gap-3">
              <item.icon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
              <span>{item.label}</span>
            </div>
          </Link>
        ))}
      </nav>

      <div className="space-y-4">
        <h3 className="px-4 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          Categories
        </h3>
        <nav className="space-y-1">
          {categories.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-2xl transition-all hover:bg-white hover:text-primary group"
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
          <CardTitle className="text-xs font-bold uppercase tracking-widest opacity-80">Reputation Level</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {user ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-lg font-headline font-bold">{currentRank}</span>
                <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">Lvl {level}</span>
              </div>
              <div className="relative">
                <Progress value={progress} className="h-2 bg-white/20" />
              </div>
              <p className="text-[10px] text-white/80 font-medium italic">
                {level < 5 ? `Earn ${nextLevelPoints - points} more points to reach Lvl ${level + 1}!` : 'You have reached Master Solver status!'}
              </p>
              <div className="flex gap-1 pt-2">
                {Array.from({ length: level }).map((_, i) => (
                  <div key={i} className="h-6 w-6 rounded-lg bg-white/20 flex items-center justify-center">
                    <Trophy className="h-3 w-3 text-white" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-xs font-medium opacity-80 mb-4">Sign in to track your reputation progress</p>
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
