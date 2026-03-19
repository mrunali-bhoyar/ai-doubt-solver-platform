"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { AIStudyBuddyWindow } from "@/components/chat/AIStudyBuddyWindow";
import { useState, useMemo } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, where, addDoc, serverTimestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Loader2, BrainCircuit, Plus, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";

export default function AIStudyBuddyPage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Simplified query to avoid index requirements during prototype
  const chatsQuery = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return query(
      collection(db, 'ai_chats'),
      where('userId', '==', user.uid)
    );
  }, [db, user?.uid]);

  const { data: rawChats, isLoading: loadingChats } = useCollection(chatsQuery);

  // Sort client-side to avoid composite index requirements
  const chats = useMemo(() => {
    if (!rawChats) return [];
    return [...rawChats].sort((a, b) => {
      const timeA = a.updatedAt?.seconds || 0;
      const timeB = b.updatedAt?.seconds || 0;
      return timeB - timeA;
    });
  }, [rawChats]);

  const createNewSession = () => {
    if (!user) return;
    setIsCreating(true);
    
    const sessionData = {
      userId: user.uid,
      topic: "New Study Session",
      lastMessage: "Started a new conversation with SmartBuddy",
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    };

    addDoc(collection(db, 'ai_chats'), sessionData)
      .then((docRef) => {
        setSelectedChatId(docRef.id);
      })
      .catch(async (error) => {
        if (error.code === 'permission-denied') {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: 'ai_chats',
            operation: 'create',
            requestResourceData: sessionData
          }));
        }
      })
      .finally(() => {
        setIsCreating(false);
      });
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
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
            <div className="p-6 border-b space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-headline font-bold">Study Buddy</h2>
                <Button 
                  size="icon" 
                  variant="outline" 
                  className="rounded-xl h-10 w-10 border-primary/20 text-primary hover:bg-primary/5"
                  onClick={createNewSession}
                  disabled={isCreating}
                >
                  {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Your AI Tutoring Sessions</p>
            </div>

            <ScrollArea className="flex-1">
              <div className="p-4 space-y-2">
                {loadingChats ? (
                  <div className="flex justify-center p-8"><Loader2 className="animate-spin h-6 w-6 text-primary/30" /></div>
                ) : chats && chats.length > 0 ? chats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => setSelectedChatId(chat.id)}
                    className={`w-full flex items-center gap-3 p-4 rounded-2xl transition-all text-left ${
                      selectedChatId === chat.id ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' : 'hover:bg-secondary/50'
                    }`}
                  >
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${selectedChatId === chat.id ? 'bg-white/20' : 'bg-primary/10 text-primary'}`}>
                      <BrainCircuit className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{chat.topic || 'Tutoring Session'}</p>
                      <p className={`text-[10px] truncate ${selectedChatId === chat.id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                        {chat.lastMessage || 'Ask me anything!'}
                      </p>
                    </div>
                  </button>
                )) : (
                  <div className="text-center py-12 px-4 space-y-4">
                    <MessageSquare className="h-10 w-10 text-muted-foreground/20 mx-auto" />
                    <p className="text-xs text-muted-foreground font-medium italic">No active sessions. Start a new one to chat with SmartBuddy!</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
          
          <div className="md:col-span-8 bg-card rounded-[2rem] shadow-sm overflow-hidden relative border">
            {selectedChatId ? (
              <AIStudyBuddyWindow chatId={selectedChatId} key={selectedChatId} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-12 text-center space-y-6">
                <div className="bg-primary/10 p-8 rounded-[3rem] animate-pulse">
                  <BrainCircuit className="h-16 w-16 text-primary" />
                </div>
                <div className="space-y-2 max-w-md">
                  <h2 className="text-3xl font-headline font-bold">Personal AI Tutor</h2>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Welcome to <strong>SmartBuddy</strong>. I'm here to help you master your subjects through interactive, step-by-step guidance.
                  </p>
                </div>
                <Button onClick={createNewSession} disabled={isCreating} className="rounded-2xl px-10 h-14 bg-primary text-lg font-bold shadow-xl shadow-primary/20 gap-2">
                  {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                  Start New Session
                </Button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
