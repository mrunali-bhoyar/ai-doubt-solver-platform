import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionDetail } from "@/components/questions/QuestionDetail";
import { AnswerList } from "@/components/questions/AnswerList";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function QuestionPage({ params }: Props) {
  const { id } = await params;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-6 space-y-8">
          <QuestionDetail id={id} />
          <div className="space-y-6">
            <h2 className="text-xl font-headline font-bold">Answers</h2>
            <AnswerList questionId={id} questionOwnerId={id} />
          </div>
        </main>
        <aside className="hidden lg:block lg:col-span-3">
          <TrendingQuestions />
        </aside>
      </div>
    </div>
  );
}