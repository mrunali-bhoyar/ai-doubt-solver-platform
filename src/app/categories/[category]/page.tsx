import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Badge } from "@/components/ui/badge";

export default function CategoryPage({ params }: { params: { category: string } }) {
  const categoryName = params.category.charAt(0).toUpperCase() + params.category.slice(1);
  
  const DUMMY_CATEGORY_QUESTIONS = [
    {
      id: "cat_1",
      title: `Top Doubt in ${categoryName}`,
      description: `This is a featured question specifically for the ${categoryName} community...`,
      category: categoryName,
      tags: ["#featured", `#${params.category}`],
      author: {
        name: "Community Mod",
        avatar: PlaceHolderImages.find(img => img.id === 'user1')?.imageUrl,
        points: 5000
      },
      votes: 89,
      answersCount: 12,
      timestamp: "1 day ago",
      isSolved: true
    }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-6 space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-headline font-bold flex items-center gap-3">
              {categoryName}
              <Badge variant="outline" className="rounded-full text-primary border-primary">Explore</Badge>
            </h1>
          </div>
          <div className="space-y-4">
            {DUMMY_CATEGORY_QUESTIONS.map(q => (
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