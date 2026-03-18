
"use client";

import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, addDoc, serverTimestamp, doc, updateDoc, limit } from "firebase/firestore";
import { useState, useRef, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2, Hash, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError, type SecurityRuleContext } from "@/firebase/errors";

interface ChatWindowProps {
  chatId: string;
}

export function ChatWindow({ chatId }: ChatWindowProps) {
  const { user } = useUser();
  const db = useFirestore();
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSubmitting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const chatRef = useMemoFirebase(() => doc(db, 'chats', chatId), [db, chatId]);
  const { data: chat, isLoading: loadingChat } = useDoc(chatRef);

  const messagesQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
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

    setIsSubmitting(true);
    const messageData = {
      text: newMessage,
      senderId: user.uid,
      senderName: user.displayName || 'Anonymous',
      senderAvatar: user.photoURL,
      createdAt: serverTimestamp(),
    };

    const chatUpdate = {
      lastMessage: newMessage,
      updatedAt: serverTimestamp()
    };

    setNewMessage("");

    addDoc(collection(db, 'chats', chatId, 'messages'), messageData)
      .then(() => {
        updateDoc(doc(db, 'chats', chatId), chatUpdate)
          .catch(async (err) => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: `chats/${chatId}`,
              operation: 'update',
              requestResourceData: chatUpdate
            } satisfies SecurityRuleContext));
          });
      })
      .catch(async (error) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `chats/${chatId}/messages`,
          operation: 'create',
          requestResourceData: messageData
        } satisfies SecurityRuleContext));
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  };

  if (loadingChat) return <div className="h-full flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Header */}
      <div className="p-6 border-b flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
            {chat?.type === 'group' ? <Hash className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
          </div>
          <div>
            <h3 className="font-headline font-bold text-lg">{chat?.name || 'Academic Discussion'}</h3>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 bg-green-500 rounded-full" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Real-time Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-6">
        <div className="space-y-6">
          {loadingMessages ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin h-6 w-6 text-primary/30" /></div>
          ) : messages?.map((msg, i) => {
            const isMe = msg.senderId === user?.uid;
            return (
              <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={msg.senderAvatar} />
                  <AvatarFallback>{msg.senderName?.[0]}</AvatarFallback>
                </Avatar>
                <div className={`space-y-1 max-w-[70%] ${isMe ? 'items-end' : ''}`}>
                  {!isMe && <p className="text-[10px] font-bold text-muted-foreground ml-1">{msg.senderName}</p>}
                  <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                    isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-secondary/30 rounded-tl-none'
                  }`}>
                    {msg.text}
                  </div>
                  <p className="text-[8px] text-muted-foreground font-bold px-1">
                    {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Sending...'}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-6 bg-white border-t">
        <div className="flex gap-3 bg-secondary/20 p-2 rounded-2xl border-2 border-transparent focus-within:border-primary/20 transition-all">
          <Input 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your academic doubt or insight..." 
            className="flex-1 bg-transparent border-none focus-visible:ring-0 shadow-none h-12"
          />
          <Button 
            type="submit" 
            disabled={isSending || !newMessage.trim()}
            className="h-12 w-12 rounded-xl bg-primary hover:bg-primary/90 p-0 shadow-lg shadow-primary/20"
          >
            {isSending ? <Loader2 className="animate-spin h-5 w-5" /> : <Send className="h-5 w-5" />}
          </Button>
        </div>
      </form>
    </div>
  );
}
