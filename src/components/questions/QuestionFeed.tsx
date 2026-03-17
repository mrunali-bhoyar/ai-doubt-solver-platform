"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QuestionCard } from "./QuestionCard";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const DUMMY_QUESTIONS = [
  {
    id: "1",
    title: "How to implement a custom sorting algorithm in Java?",
    description: "I am trying to understand how QuickSort works under the hood. Can someone explain the partition logic and provide a clean Java implementation?",
    category: "Programming",
    tags: ["#java", "#algorithms"],
    author: {
      name: "Alex Dev",
      avatar: PlaceHolderImages.find(img => img.id === 'user1')?.imageUrl,
      points: 450
    },
    votes: 24,
    answersCount: 3,
    timestamp: "2 hours ago",
    isSolved: true
  },
  {
    id: "2",
    title: "Derivation of the Quadratic Formula",
    description: "Can someone show the step-by-step process of completing the square to derive x = [-b ± sqrt(b² - 4ac)] / 2a?",
    category: "Mathematics",
    tags: ["#algebra", "#derivation"],
    author: {
      name: "Sarah Miller",
      avatar: PlaceHolderImages.find(img => img.id === 'user2')?.imageUrl,
      points: 120
    },
    votes: 15,
    answersCount: 1,
    timestamp: "5 hours ago",
    isSolved: false
  },
  {
    id: "3",
    title: "What is the primary difference between Mitosis and Meiosis?",
    description: "Looking for a high-level summary of the key differences including the number of daughter cells and genetic variation.",
    category: "Science",
    tags: ["#biology", "#genetics"],
    author: {
      name: "Chris Evans",
      avatar: PlaceHolderImages.find(img => img.id === 'user1')?.imageUrl,
      points: 890
    },
    votes: 42,
    answersCount: 5,
    timestamp: "8 hours ago",
    isSolved: true
  }
];

export function QuestionFeed() {
  return (
    <div className="space-y-6">
      <Tabs defaultValue="latest" className="w-full">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-headline font-bold">Question Hub</h2>
          <TabsList className="bg-white/50 border border-border rounded-full p-1 h-10">
            <TabsTrigger value="latest" className="rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-white">
              Latest
            </TabsTrigger>
            <TabsTrigger value="trending" className="rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-white">
              Trending
            </TabsTrigger>
            <TabsTrigger value="top" className="rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-white">
              Top Rated
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="latest" className="space-y-4">
          {DUMMY_QUESTIONS.map(q => (
            <QuestionCard key={q.id} question={q} />
          ))}
        </TabsContent>
        <TabsContent value="trending">
          <div className="text-center py-20 text-muted-foreground">Fetching trending discussions...</div>
        </TabsContent>
        <TabsContent value="top">
           <div className="text-center py-20 text-muted-foreground">Loading top rated questions...</div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
