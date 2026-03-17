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
  HelpCircle
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const navItems = [
  { icon: LayoutDashboard, label: "Feed", href: "/" },
  { icon: HelpCircle, label: "Unanswered", href: "/unanswered", badge: "12" },
  { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
  { icon: History, label: "My Activity", href: "/activity" },
];

const categories = [
  { icon: Calculator, label: "Mathematics", href: "/categories/math" },
  { icon: FlaskConical, label: "Science", href: "/categories/science" },
  { icon: Code, label: "Programming", href: "/categories/programming" },
  { icon: Languages, label: "Languages", href: "/categories/languages" },
  { icon: BookOpen, label: "Literature", href: "/categories/literature" },
];

export function Sidebar() {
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
            {item.badge && (
              <Badge variant="secondary" className="bg-primary/10 text-primary font-bold rounded-lg h-5 px-1.5 text-[10px]">
                {item.badge}
              </Badge>
            )}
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
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-lg font-headline font-bold">Expert Solver</span>
              <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">Lvl 4</span>
            </div>
            <div className="relative">
              <Progress value={75} className="h-2 bg-white/20" />
              <div className="absolute top-0 right-0 h-full bg-white/30 rounded-full" />
            </div>
            <p className="text-[10px] text-white/80 font-medium italic">
              Solve 3 more coding doubts to unlock Master badge!
            </p>
          </div>
          <div className="flex gap-1">
            {[1,2,3].map(i => (
              <div key={i} className="h-6 w-6 rounded-lg bg-white/20 flex items-center justify-center">
                <Trophy className="h-3 w-3 text-white" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}