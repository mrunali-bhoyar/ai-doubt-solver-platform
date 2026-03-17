"use client";

import { 
  ChevronUp, 
  ChevronDown, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  Share2, 
  Bookmark,
  Sparkles,
  Award
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export function QuestionCard({ question }: { question: any }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group bg-white rounded-[2rem]">
      <CardHeader className="p-6 pb-2">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary/5 text-primary border-none rounded-xl px-3 py-1 text-[10px] uppercase font-bold tracking-widest hover:bg-primary/10">
              {question.category}
            </Badge>
            {question.isSolved && (
              <Badge className="bg-green-500/10 text-green-600 hover:bg-green-500/15 border-none rounded-xl px-3 py-1 text-[10px] uppercase font-bold tracking-widest flex gap-1 items-center">
                <CheckCircle2 className="h-3 w-3" />
                Solved
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-bold uppercase tracking-wider">
            <Clock className="h-3.5 w-3.5" />
            {question.timestamp}
          </div>
        </div>
        <Link href={`/questions/${question.id}`}>
          <h3 className="text-xl font-headline font-bold leading-tight group-hover:text-primary transition-colors mb-2">
            {question.title}
          </h3>
        </Link>
      </CardHeader>

      <CardContent className="p-6 pt-0">
        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-4 font-medium">
          {question.description}
        </p>
        <div className="flex flex-wrap gap-2">
          {question.tags.map((tag: string) => (
            <span key={tag} className="text-xs font-bold text-accent bg-accent/5 px-2.5 py-1 rounded-lg">
              {tag}
            </span>
          ))}
        </div>
      </CardContent>

      <div className="px-6 py-4 border-t bg-secondary/5 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-1 bg-white rounded-2xl p-1 border shadow-sm">
            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/5">
              <ChevronUp className="h-5 w-5" />
            </Button>
            <span className="text-sm font-bold min-w-[2rem] text-center">{question.votes}</span>
            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/5">
              <ChevronDown className="h-5 w-5" />
            </Button>
          </div>

          <Link href={`/questions/${question.id}`} className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
            <div className="p-2 bg-white rounded-xl shadow-sm">
              <MessageSquare className="h-4 w-4" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider">{question.answersCount} Answers</span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 pr-4 border-r">
             <Avatar className="h-7 w-7 border-2 border-white shadow-sm">
                <AvatarImage src={question.author.avatar} />
                <AvatarFallback>U</AvatarFallback>
             </Avatar>
             <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground uppercase leading-none mb-0.5">Asked By</span>
                <span className="text-xs font-bold leading-none">{question.author.name}</span>
             </div>
          </div>
          <div className="flex items-center gap-1">
             <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-muted-foreground hover:text-primary">
                <Bookmark className="h-4 w-4" />
             </Button>
             <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-muted-foreground hover:text-primary">
                <Share2 className="h-4 w-4" />
             </Button>
          </div>
        </div>
      </div>
      
      <div className="bg-primary/5 px-6 py-3 flex items-center justify-between border-t border-primary/10">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary animate-pulse" />
          <span className="text-[10px] font-bold text-primary uppercase tracking-[0.2em]">
            AI Solution Available
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-accent uppercase tracking-widest">
           <Award className="h-3.5 w-3.5" />
           Top Choice
        </div>
      </div>
    </Card>
  );
}