"use client";

import { 
  ChevronUp, 
  ChevronDown, 
  Clock, 
  Share2, 
  Bookmark,
  Award,
  AlertCircle
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { AIAnswerSection } from "./AIAnswerSection";

export function QuestionDetail({ id }: { id: string }) {
  // In a real app, you would fetch these details based on `id`
  const question = {
    title: "How to implement a custom sorting algorithm in Java?",
    description: "I am trying to understand how QuickSort works under the hood. I know it's a divide and conquer algorithm, but I'm struggling with the partition logic and pivot selection. Can someone explain the partition logic clearly and provide a clean Java implementation that uses the last element as the pivot?",
    subject: "Programming",
    tags: ["#java", "#algorithms", "#quicksort"],
    votes: 24,
    time: "2 hours ago"
  };

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm overflow-hidden rounded-3xl">
        <CardHeader className="p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                <AvatarImage src={PlaceHolderImages.find(i => i.id === 'user1')?.imageUrl} />
                <AvatarFallback>U</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-bold">Alex Dev</p>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                  <Clock className="h-3.5 w-3.5" />
                  Asked {question.time}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" className="h-10 w-10 rounded-full border-border hover:bg-secondary">
                <Share2 className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="outline" className="h-10 w-10 rounded-full border-border hover:bg-secondary">
                <Bookmark className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-headline font-bold leading-tight mb-6">
            {question.title}
          </h1>

          <div className="flex flex-wrap gap-2 mb-2">
             <Badge variant="secondary" className="bg-primary/5 text-primary border-none px-4 py-1.5 rounded-xl font-bold uppercase tracking-widest text-[10px]">
               {question.subject}
             </Badge>
             {question.tags.map(tag => (
               <span key={tag} className="text-sm font-bold text-accent bg-accent/5 px-3 py-1 rounded-xl">
                 {tag}
               </span>
             ))}
          </div>
        </CardHeader>

        <CardContent className="p-8 pt-0">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex md:flex-col items-center gap-3 pt-2">
              <Button variant="outline" className="h-14 w-14 rounded-2xl flex flex-col gap-0 p-0 hover:bg-primary/5 hover:border-primary/30 transition-all border-2 group">
                <ChevronUp className="h-8 w-8 text-muted-foreground group-hover:text-primary" />
              </Button>
              <div className="bg-secondary/30 w-14 py-2 rounded-xl text-center">
                <span className="text-xl font-bold">{question.votes}</span>
              </div>
              <Button variant="outline" className="h-14 w-14 rounded-2xl flex flex-col gap-0 p-0 hover:bg-destructive/5 hover:border-destructive/30 transition-all border-2 group">
                <ChevronDown className="h-8 w-8 text-muted-foreground group-hover:text-destructive" />
              </Button>
            </div>
            
            <div className="flex-1 space-y-8">
              <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed text-base">
                {question.description.split('\n').map((para, i) => (
                  <p key={i} className="mb-4">{para}</p>
                ))}
              </div>

              {/* AI Answer Integrated Component */}
              <AIAnswerSection questionText={question.title} subject={question.subject} />
              
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3 p-4 bg-accent/5 border border-accent/10 rounded-2xl text-accent">
        <AlertCircle className="h-5 w-5 flex-shrink-0" />
        <p className="text-sm font-bold">
          TIP: Answers with code snippets get 20% more upvotes on average!
        </p>
      </div>
    </div>
  );
}