import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Star, Target } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const leaderboardData = [
  { name: "John Doe", points: 4500, solved: 120, badge: "Master Solver", avatar: PlaceHolderImages.find(i => i.id === 'user1')?.imageUrl },
  { name: "Sarah Miller", points: 4200, solved: 98, badge: "Elite Contributor", avatar: PlaceHolderImages.find(i => i.id === 'user2')?.imageUrl },
  { name: "Alex Johnson", points: 3800, solved: 85, badge: "Expert Helper", avatar: PlaceHolderImages.find(i => i.id === 'user1')?.imageUrl },
  { name: "Emily White", points: 3100, solved: 72, badge: "Helping Star", avatar: PlaceHolderImages.find(i => i.id === 'user2')?.imageUrl },
  { name: "Michael Chen", points: 2900, solved: 64, badge: "Problem Solver", avatar: PlaceHolderImages.find(i => i.id === 'user1')?.imageUrl },
  { name: "Lisa Brown", points: 2500, solved: 51, badge: "Active Member", avatar: PlaceHolderImages.find(i => i.id === 'user2')?.imageUrl },
];

export default function LeaderboardPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-9 space-y-8">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 bg-gradient-to-br from-primary to-accent rounded-3xl p-8 text-white relative overflow-hidden">
              <Trophy className="absolute -right-4 -bottom-4 h-40 w-40 text-white/10" />
              <h1 className="text-3xl font-headline font-bold mb-4">Global Leaderboard</h1>
              <p className="text-white/80 max-w-md mb-8 leading-relaxed">
                Join the top solvers and help the community. Top contributors get exclusive SmartDoubt AI badges and early access to new AI features.
              </p>
              <div className="flex gap-4">
                <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-white/70 mb-1">Your Rank</p>
                  <p className="text-2xl font-headline font-bold">#245</p>
                </div>
                <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-white/70 mb-1">Points</p>
                  <p className="text-2xl font-headline font-bold">1240</p>
                </div>
              </div>
            </div>

            <div className="w-full md:w-80 space-y-4">
               <Card className="border-none shadow-sm h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-headline flex items-center gap-2">
                       <Star className="h-4 w-4 text-yellow-500" />
                       Earning Points
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Ask Question</span>
                      <span className="font-bold text-green-600">+2 pts</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Submit Answer</span>
                      <span className="font-bold text-green-600">+5 pts</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Best Answer selected</span>
                      <span className="font-bold text-green-600">+15 pts</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Upvote received</span>
                      <span className="font-bold text-green-600">+10 pts</span>
                    </div>
                  </CardContent>
               </Card>
            </div>
          </div>

          <Card className="border-none shadow-sm overflow-hidden">
             <CardContent className="p-0">
                <div className="overflow-x-auto">
                   <table className="w-full text-left">
                      <thead className="bg-secondary/30 border-b">
                         <tr>
                            <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground w-20">Rank</th>
                            <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">Contributor</th>
                            <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">Solved</th>
                            <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">Points</th>
                            <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">Badge</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y">
                         {leaderboardData.map((user, idx) => (
                            <tr key={user.name} className="hover:bg-primary/5 transition-colors group">
                               <td className="px-6 py-4">
                                  {idx === 0 ? <Medal className="h-6 w-6 text-yellow-500" /> : 
                                   idx === 1 ? <Medal className="h-6 w-6 text-slate-400" /> :
                                   idx === 2 ? <Medal className="h-6 w-6 text-amber-600" /> :
                                   <span className="text-sm font-bold text-muted-foreground">#{idx + 1}</span>}
                               </td>
                               <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                     <Avatar className="h-10 w-10 border border-border transition-transform group-hover:scale-105">
                                        <AvatarImage src={user.avatar} />
                                        <AvatarFallback>{user.name[0]}</AvatarFallback>
                                     </Avatar>
                                     <span className="text-sm font-bold">{user.name}</span>
                                  </div>
                               </td>
                               <td className="px-6 py-4 text-sm font-medium">{user.solved}</td>
                               <td className="px-6 py-4">
                                  <span className="text-sm font-bold text-primary">{user.points.toLocaleString()}</span>
                               </td>
                               <td className="px-6 py-4">
                                  <Badge variant="outline" className="rounded-full bg-white text-[10px] uppercase font-bold tracking-tight">
                                     {user.badge}
                                  </Badge>
                               </td>
                            </tr>
                         ))}
                      </tbody>
                   </table>
                </div>
             </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
