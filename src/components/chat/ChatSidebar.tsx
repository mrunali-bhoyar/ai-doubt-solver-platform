"use client";

import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { query, collection, where } from "firebase/firestore";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Hash, User, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo } from "react";

interface ChatSidebarProps {
  selectedChatId: string | null;
  onSelectChat: (id: string) => void;
}

export function ChatSidebar({ selectedChatId, onSelectChat }: ChatSidebarProps) {
  const { user } = useUser();
  const db = useFirestore();
  const [search, setSearch] = useState("");

  // Simplified queries to avoid index requirements during prototype
  const groupRoomsQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'chats'), 
      where('type', '==', 'group')
    );
  }, [db]);

  const directChatsQuery = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return query(
      collection(db, 'chats'), 
      where('participants', 'array-contains', user.uid)
    );
  }, [db, user?.uid]);

  const { data: rawGroups, isLoading: loadingGroups } = useCollection(groupRoomsQuery);
  const { data: rawDirects, isLoading: loadingDirects } = useCollection(directChatsQuery);

  // Client-side sorting and filtering
  const groups = useMemo(() => {
    if (!rawGroups) return [];
    return [...rawGroups]
      .filter(g => g.name?.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
  }, [rawGroups, search]);

  const directChats = useMemo(() => {
    if (!rawDirects) return [];
    return [...rawDirects]
      .filter(d => d.type === 'direct' && (d.lastMessage?.toLowerCase().includes(search.toLowerCase()) || search === ""))
      .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
  }, [rawDirects, search]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b space-y-4">
        <h2 className="text-xl font-headline font-bold">Discussions</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search chats..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-xl bg-secondary/30 border-none h-10"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Subject Rooms */}
          <div className="space-y-2">
            <p className="px-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Subject Rooms</p>
            {loadingGroups ? (
              <div className="flex justify-center p-4"><Loader2 className="animate-spin h-4 w-4 text-primary" /></div>
            ) : groups?.map((group) => (
              <button
                key={group.id}
                onClick={() => onSelectChat(group.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${
                  selectedChatId === group.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'hover:bg-secondary/50'
                }`}
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${selectedChatId === group.id ? 'bg-white/20' : 'bg-primary/10 text-primary'}`}>
                  <Hash className="h-5 w-5" />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{group.name}</p>
                  <p className={`text-[10px] truncate ${selectedChatId === group.id ? 'text-white/70' : 'text-muted-foreground'}`}>
                    Live Discussion Room
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Direct Messages */}
          <div className="space-y-2">
            <p className="px-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Direct Messages</p>
            {loadingDirects ? (
              <div className="flex justify-center p-4"><Loader2 className="animate-spin h-4 w-4 text-primary" /></div>
            ) : directChats && directChats.length > 0 ? directChats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${
                  selectedChatId === chat.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'hover:bg-secondary/50'
                }`}
              >
                <Avatar className="h-10 w-10 border-2 border-white">
                  <AvatarFallback><User className="h-5 w-5" /></AvatarFallback>
                </Avatar>
                <div className="text-left flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">Study Session</p>
                  <p className={`text-[10px] truncate ${selectedChatId === chat.id ? 'text-white/70' : 'text-muted-foreground'}`}>
                    {chat.lastMessage || 'Start a conversation'}
                  </p>
                </div>
              </button>
            )) : !loadingDirects && (
              <p className="text-[10px] italic text-muted-foreground px-2 py-4">No private chats yet.</p>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
