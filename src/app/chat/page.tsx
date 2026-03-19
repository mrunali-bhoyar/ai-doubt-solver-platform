"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { useState } from "react";
import { useUser } from "@/firebase";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare } from "lucide-react";

export default function ChatPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  if (!user) {
    router.push("/login");
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-120px)]">
        <aside className="hidden lg:block lg:col-span-3 h-full overflow-y-auto">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-9 grid grid-cols-1 md:grid-cols-12 gap-6 h-full">
          <div className="md:col-span-4 bg-card rounded-[2rem] shadow-sm overflow-hidden flex flex-col border">
            <ChatSidebar 
              selectedChatId={selectedChatId} 
              onSelectChat={setSelectedChatId} 
            />
          </div>
          
          <div className="md:col-span-8 bg-card rounded-[2rem] shadow-sm overflow-hidden border">
            {selectedChatId ? (
              <ChatWindow chatId={selectedChatId} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-12 text-center space-y-4">
                <div className="bg-primary/10 p-6 rounded-[2rem]">
                  <MessageSquare className="h-12 w-12 text-primary" />
                </div>
                <div>
                  <h2 className="text-2xl font-headline font-bold">Your Academic Hub</h2>
                  <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                    Select a subject room or a peer to start a real-time discussion.
                  </p>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
