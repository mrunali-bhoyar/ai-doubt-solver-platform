"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionDetail } from "@/components/questions/QuestionDetail";
import { TrendingQuestions } from "@/components/questions/TrendingQuestions";
import { use, useMemo } from "react";

type Props = {
  params: Promise<{ id: string }>;
};

export default function QuestionPage({ params }: Props) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        <main className="lg:col-span-6 space-y-8">
          <QuestionDetail id={id} />
        </main>
        <aside className="hidden lg:block lg:col-span-3">
          <TrendingQuestions />
        </aside>
      </div>
    </div>
  );
}
