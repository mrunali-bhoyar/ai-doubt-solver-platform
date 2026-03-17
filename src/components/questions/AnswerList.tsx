"use client";

import { 
  ChevronUp, 
  ChevronDown, 
  CheckCircle2, 
  MessageCircle, 
  Award,
  MoreVertical
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Textarea } from "@/components/ui/textarea";

const DUMMY_ANSWERS = [
  {
    id: "ans_1",
    content: "QuickSort uses a divide-and-conquer strategy. Here is a basic implementation:\n\n```java\npublic void quickSort(int[] arr, int begin, int end) {\n    if (begin < end) {\n        int partitionIndex = partition(arr, begin, end);\n        quickSort(arr, begin, partitionIndex-1);\n        quickSort(arr, partitionIndex+1, end);\n    }\n}\n```\nThe partition logic is key - it places the pivot in its correct sorted position.",
    author: {
      name: "Java Master",
      avatar: PlaceHolderImages.find(i => i.id === 'user2')?.imageUrl,
      badge: "Expert Helper"
    },
    votes: 12,
    isBest: true,
    timestamp: "1 hour ago"
  }
];

export function AnswerList({ questionId }: { questionId: string }) {
  return (
    <div className="space-y-6">
      {/* Community Answers */}
      <div className="space-y-4">
        {DUMMY_ANSWERS.map((answer) => (
          <Card key={answer.id} className={`border-none shadow-sm relative overflow-hidden ${answer.isBest ? 'ring-2 ring-green-500/20' : ''}`}>
            {answer.isBest && (
              <div className="absolute top-0 right-0 bg-green-500 text-white px-3 py-1 rounded-bl-xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Best Answer
              </div>
            )}
            <CardContent className="p-6">
              <div className="flex gap-4">
                <div className="flex flex-col items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-primary/10 hover:text-primary">
                    <ChevronUp className="h-6 w-6" />
                  </Button>
                  <span className="text-sm font-bold">{answer.votes}</span>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive">
                    <ChevronDown className="h-6 w-6" />
                  </Button>
                </div>
                
                <div className="flex-1 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8 border border-border">
                        <AvatarImage src={answer.author.avatar} />
                        <AvatarFallback>U</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-bold">{answer.author.name}</p>
                        <Badge variant="secondary" className="text-[9px] h-4 uppercase font-bold tracking-tighter bg-accent/10 text-accent">
                          {answer.author.badge}
                        </Badge>
                      </div>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{answer.timestamp}</span>
                  </div>

                  <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {answer.content}
                  </div>

                  <div className="flex items-center gap-4 pt-2 border-t border-border/50">
                    <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold gap-2 rounded-full text-muted-foreground hover:text-primary">
                      <MessageCircle className="h-4 w-4" />
                      Comment
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold gap-2 rounded-full text-muted-foreground hover:text-primary">
                      <Award className="h-4 w-4" />
                      Award
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full ml-auto">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Your Answer Input */}
      <div className="space-y-4 pt-4 border-t border-border">
        <h3 className="text-lg font-headline font-bold">Your Contribution</h3>
        <Card className="border-none shadow-sm">
          <CardContent className="p-4 space-y-4">
            <Textarea 
              placeholder="Provide a detailed, helpful answer to earn +5 points..." 
              className="min-h-[120px] resize-none border-none focus-visible:ring-0 text-sm font-body bg-secondary/20 rounded-xl"
            />
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-muted-foreground">
                Follow our community guidelines for helpful answers.
              </p>
              <Button className="rounded-full px-8 bg-primary hover:bg-primary/90">
                Post Answer
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
