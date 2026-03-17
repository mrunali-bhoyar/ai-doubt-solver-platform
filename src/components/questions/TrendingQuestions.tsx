import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Flame, TrendingUp, Users } from "lucide-react";
import Link from "next/link";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const trending = [
  { id: "1", title: "React 19 vs 18 differences?", views: "2.4k" },
  { id: "2", title: "Limit of sin(x)/x as x approaches 0", views: "1.8k" },
  { id: "3", title: "Photosynthesis simplified steps", views: "1.2k" },
];

const topContributors = [
  { name: "John Doe", pts: 4500, img: PlaceHolderImages.find(i => i.id === 'user1')?.imageUrl },
  { name: "Jane Smith", pts: 3200, img: PlaceHolderImages.find(i => i.id === 'user2')?.imageUrl },
  { name: "Bob Wilson", pts: 2100, img: PlaceHolderImages.find(i => i.id === 'user1')?.imageUrl },
];

export function TrendingQuestions() {
  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-headline flex items-center gap-2">
            <Flame className="h-4 w-4 text-orange-500" />
            Trending Now
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {trending.map((item) => (
            <Link 
              key={item.id} 
              href={`/questions/${item.id}`} 
              className="block group"
            >
              <p className="text-sm font-medium group-hover:text-primary transition-colors line-clamp-1">
                {item.title}
              </p>
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-1">
                <TrendingUp className="h-3 w-3" />
                {item.views} weekly views
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-headline flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Top Helpers
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {topContributors.map((user, idx) => (
            <div key={user.name} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-muted-foreground w-4">{idx + 1}</span>
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarImage src={user.img} />
                  <AvatarFallback>{user.name[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="text-[10px] text-muted-foreground">{user.pts} reputation</p>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px] h-5">
                {idx === 0 ? "Master" : idx === 1 ? "Expert" : "Helper"}
              </Badge>
            </div>
          ))}
          <Link href="/leaderboard" className="block text-center text-xs font-bold text-primary hover:underline mt-2">
            View Full Leaderboard
          </Link>
        </CardContent>
      </Card>
      
      <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10 text-center">
        <h4 className="text-sm font-headline font-bold mb-2">Become a Top Helper</h4>
        <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
          Answer community questions and earn up to 50 points daily.
        </p>
        <Button variant="outline" className="w-full text-xs font-bold rounded-full border-primary text-primary hover:bg-primary hover:text-white">
          Start Answering
        </Button>
      </div>
    </div>
  );
}
