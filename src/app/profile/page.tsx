import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { 
  Settings, 
  MapPin, 
  Calendar, 
  Mail, 
  Star, 
  Trophy, 
  Award, 
  CheckCircle2, 
  BrainCircuit,
  MessageSquare,
  ThumbsUp
} from "lucide-react";

export default function ProfilePage() {
  const userImage = PlaceHolderImages.find(i => i.id === 'user1')?.imageUrl;

  const userStats = [
    { label: "Questions Asked", value: "24", icon: MessageSquare },
    { label: "Answers Given", value: "86", icon: CheckCircle2 },
    { label: "Upvotes Received", value: "1.2k", icon: ThumbsUp },
    { label: "Best Answers", value: "12", icon: Award },
  ];

  const badges = [
    { name: "Top Contributor", icon: Trophy, color: "text-yellow-500", bg: "bg-yellow-50" },
    { name: "AI Explorer", icon: BrainCircuit, color: "text-blue-500", bg: "bg-blue-50" },
    { name: "Consistent Helper", icon: Star, color: "text-purple-500", bg: "bg-purple-50" },
    { name: "Verified Solver", icon: CheckCircle2, color: "text-green-500", bg: "bg-green-50" },
  ];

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
                    <AvatarImage src={userImage} />
                    <AvatarFallback>AD</AvatarFallback>
                  </Avatar>
                  <div className="pb-2 space-y-1">
                    <h1 className="text-3xl font-headline font-bold">Alex Dev</h1>
                    <div className="flex flex-wrap gap-4 text-xs font-medium text-muted-foreground">
                      <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> alex.dev@example.com</span>
                      <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> San Francisco, CA</span>
                      <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Joined March 2024</span>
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
                        <span>Current Points: 1,240</span>
                        <span className="text-primary">Level 4 Expert</span>
                      </div>
                      <Progress value={75} className="h-3 rounded-full" />
                      <p className="text-xs text-muted-foreground text-center">
                        Earn 260 more points to reach <strong>Elite Solver</strong> status.
                      </p>
                    </div>
                    <div className="pt-4 border-t space-y-4">
                       <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Recent Badges Earned</h4>
                       <div className="grid grid-cols-2 gap-3">
                         {badges.map((badge) => (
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
                      Passionate computer science student with a focus on algorithms and backend development. I love helping others solve complex doubts because it helps me learn faster too! 
                    </p>
                    <div className="mt-8 space-y-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Expertise Areas</h4>
                      <div className="flex flex-wrap gap-2">
                        {["Java", "Algorithms", "Mathematics", "React", "Cloud"].map(tag => (
                          <Badge key={tag} variant="secondary" className="bg-primary/5 text-primary border-none rounded-lg px-3 py-1 text-xs">
                            {tag}
                          </Badge>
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
