"use client";

import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, addDoc, serverTimestamp, doc, updateDoc, limit } from "firebase/firestore";
import { useState, useRef, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2, BrainCircuit, RefreshCcw, Info, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { aiStudyBuddyChat } from "@/ai/flows/ai-study-buddy-flow";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";

interface AIStudyBuddyWindowProps {
  chatId: string;
}

export function AIStudyBuddyWindow({ chatId }: AIStudyBuddyWindowProps) {
  const { user } = useUser();
  const db = useFirestore();
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const chatRef = useMemoFirebase(() => (chatId ? doc(db, 'ai_chats', chatId) : null), [db, chatId]);
  const { data: chat, isLoading: loadingChat } = useDoc(chatRef);

  const messagesQuery = useMemoFirebase(() => {
    if (!chatId) return null;
    return query(
      collection(db, 'ai_chats', chatId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
  }, [db, chatId]);

  const { data: messages, isLoading: loadingMessages } = useCollection(messagesQuery);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newMessage.trim() || isSending) return;

    const studentMessage = newMessage.trim();
    setNewMessage("");
    setIsSending(true);

    const studentMsgData = {
      text: studentMessage,
      role: 'user',
      senderName: user.displayName || 'Student',
      senderAvatar: user.photoURL,
      createdAt: serverTimestamp(),
    };

    try {
      // 1. Save student message (Non-blocking as per guidelines)
      addDoc(collection(db, 'ai_chats', chatId, 'messages'), studentMsgData)
        .catch(async (err) => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `ai_chats/${chatId}/messages`,
            operation: 'create',
            requestResourceData: studentMsgData
          }));
        });

      // 2. Prepare history for AI (exclude current message if it appeared in messages collection via optimistic update)
      const history = (messages || [])
        .filter(m => m.createdAt && m.text !== studentMessage) 
        .map(m => ({
          role: m.role === 'user' ? 'user' as const : 'model' as const,
          content: [{ text: m.text }]
        }));

      // 3. Call AI Flow
      const aiResult = await aiStudyBuddyChat({
        history,
        message: studentMessage
      });

      // 4. Validate and Log AI response
      console.log("AI Response:", aiResult);
      
      // withAIRetry might return a string fallback or an object { response: string }
      const safeText = (aiResult && typeof aiResult === 'object' && 'response' in aiResult && typeof aiResult.response === 'string')
        ? aiResult.response
        : (typeof aiResult === 'string' ? aiResult : "⚠️ AI could not generate a response. Please try again.");

      // 5. Save AI message (Non-blocking)
      const aiMsgData = {
        text: safeText,
        role: 'model',
        senderName: "SmartBuddy",
        senderAvatar: "https://picsum.photos/seed/ai-buddy/100/100",
        createdAt: serverTimestamp(),
      };

      addDoc(collection(db, 'ai_chats', chatId, 'messages'), aiMsgData)
        .catch(async (err) => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `ai_chats/${chatId}/messages`,
            operation: 'create',
            requestResourceData: aiMsgData
          }));
        });

      // 6. Update session metadata
      updateDoc(doc(db, 'ai_chats', chatId), {
        lastMessage: safeText.slice(0, 100),
        updatedAt: serverTimestamp()
      }).catch(() => {});

    } catch (error: any) {
      console.error("Study Buddy Error:", error);
      toast({ variant: "destructive", title: "SmartBuddy Error", description: "I'm having trouble thinking right now. Please try again." });
    } finally {
      setIsSending(false);
    }
  };

  if (loadingChat) return <div className="h-full flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Header */}
      <div className="p-6 border-b flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-headline font-bold text-lg">{chat?.topic || 'Tutoring Session'}</h3>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">AI Teaching Mode Active</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
           <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10 text-muted-foreground hover:bg-secondary">
              <RefreshCcw className="h-4 w-4" />
           </Button>
           <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10 text-muted-foreground hover:bg-secondary">
              <Info className="h-4 w-4" />
           </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-6">
        <div className="space-y-8">
          {messages && messages.length === 0 && !loadingMessages && (
            <div className="py-12 text-center space-y-4">
              <div className="bg-primary/5 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
                <Sparkles className="h-8 w-8 text-primary/40" />
              </div>
              <div className="space-y-1">
                <p className="font-bold text-slate-800">Start the conversation!</p>
                <p className="text-xs text-muted-foreground max-w-[200px] mx-auto leading-relaxed">Ask SmartBuddy about a math problem, a coding concept, or exam prep.</p>
              </div>
            </div>
          )}

          {loadingMessages ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin h-6 w-6 text-primary/30" /></div>
          ) : messages?.map((msg, i) => {
            const isMe = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex gap-4 ${isMe ? 'flex-row-reverse' : ''} animate-in fade-in slide-in-from-bottom-2`}>
                <Avatar className={`h-10 w-10 shrink-0 border-2 border-white shadow-sm ${!isMe ? 'ring-2 ring-primary/10' : ''}`}>
                  <AvatarImage src={msg.senderAvatar} />
                  <AvatarFallback>{msg.senderName?.[0]}</AvatarFallback>
                </Avatar>
                <div className={`space-y-1.5 max-w-[80%] ${isMe ? 'items-end' : ''}`}>
                  <div className={`flex items-center gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                    <p className="text-[10px] font-bold text-muted-foreground">{msg.senderName}</p>
                    <p className="text-[8px] text-muted-foreground/50 font-bold">
                      {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '...'}
                    </p>
                  </div>
                  <div className={`p-4 rounded-[1.5rem] text-sm leading-relaxed shadow-sm ${
                    isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-secondary/20 rounded-tl-none text-slate-700'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              </div>
            );
          })}
          
          {isSending && (
            <div className="flex gap-4 animate-in fade-in duration-300">
              <Avatar className="h-10 w-10 shrink-0 border-2 border-white shadow-sm ring-2 ring-primary/10">
                <AvatarImage src="https://picsum.photos/seed/ai-buddy/100/100" />
                <AvatarFallback>AI</AvatarFallback>
              </Avatar>
              <div className="bg-secondary/20 p-4 rounded-[1.5rem] rounded-tl-none">
                <div className="flex gap-1.5">
                  <span className="h-1.5 w-1.5 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 bg-primary/40 rounded-full animate-bounce" />
                </div>
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-6 bg-white border-t">
        <div className="flex gap-3 bg-secondary/30 p-2 rounded-3xl border-2 border-transparent focus-within:border-primary/20 transition-all shadow-inner">
          <Input 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Ask your study buddy anything..." 
            disabled={isSending}
            className="flex-1 bg-transparent border-none focus-visible:ring-0 shadow-none h-14 px-4 text-base"
          />
          <Button 
            type="submit" 
            disabled={isSending || !newMessage.trim()}
            className="h-14 w-14 rounded-2xl bg-primary hover:bg-primary/90 p-0 shadow-xl shadow-primary/20 transition-transform active:scale-95"
          >
            {isSending ? <Loader2 className="animate-spin h-6 w-6" /> : <Send className="h-6 w-6" />}
          </Button>
        </div>
        <p className="text-[9px] text-center text-muted-foreground mt-3 font-bold uppercase tracking-[0.15em] opacity-50">
          SmartBuddy is an AI tutor. Verify critical facts before exams.
        </p>
      </form>
    </div>
  );
}
