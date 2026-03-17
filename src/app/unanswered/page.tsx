import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { HelpCircle } from "lucide-react";

const UNANSWERED_DUMMY = [
  {
    id: "ua_1",
    title: "Understanding the difference between let and var in JS",
    description: "I'm new to ES6 and keep seeing 'let' used everywhere. Why should I use it over 'var'?",
    category: "Programming",
    tags: ["#javascript", "#basics"],
    author: {
      name: "Student Beta",
      avatar: PlaceHolderImages.find(img => img.id === 'user1')?.imageUrl,
      points: 50
    },
    votes: 4,
    answersCount: 0,
    timestamp: "10 mins ago",
    isSolved: false
  },
  {
    id: "ua_2",
    title: "How to calculate the area of a trapezoid?",
    description: "I have the bases and height but I keep getting the wrong answer. Formula check please!",
    category: "Mathematics",
    tags: ["#geometry"],
    author: {
      name: "MathLearner",
      avatar: PlaceHolderImages.find(img => img.id === 'user2')?.imageUrl,
      points: 12
    },
    votes: 2,
    answersCount: 0,
    timestamp: "45 mins ago",
    isSolved: false
  }
];

export default function UnansweredPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-6 space-y-8">
          <div className="bg-primary/5 rounded-3xl p-8 border border-primary/10">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-primary rounded-2xl">
                <HelpCircle className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-headline font-bold text-primary">Unanswered Doubts</h1>
                <p className="text-muted-foreground text-sm">Help the community and earn +5 points for every helpful answer!</p>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            {UNANSWERED_DUMMY.map(q => (
              <QuestionCard key={q.id} question={q} />
            ))}
          </div>
        </main>
        <aside className="hidden lg:block lg:col-span-3">
          <TrendingQuestions />
        </aside>
      </div>
    </div>
  );
}