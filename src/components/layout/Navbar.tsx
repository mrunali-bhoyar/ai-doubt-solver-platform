"use client";

import { Search, Bell, PlusCircle, BrainCircuit, LogOut, User as UserIcon, Menu, GraduationCap, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetHeader } from "@/components/ui/sheet";
import Link from "next/link";
import { useUser, useFirestore, useCollection, useAuth, useDoc } from "@/firebase";
import { useMemoFirebase } from "@/firebase/provider";
import { collection, query, orderBy, limit, writeBatch, doc, updateDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { ThemeToggle } from "./ThemeToggle";
import { Sidebar } from "./Sidebar";
import { OfflineIndicator } from "./OfflineIndicator";

export function Navbar() {
  const { user } = useUser();
  const db = useFirestore();
  const auth = useAuth();
  const router = useRouter();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profileData } = useDoc(userDocRef);

  const notificationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(db, 'users', user.uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
  }, [db, user]);

  const { data: notifications } = useCollection(notificationsQuery);

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const markAllAsRead = async () => {
    if (!user || !notifications) return;
    const unread = notifications.filter(n => !n.isRead);
    if (unread.length === 0) return;

    const batch = writeBatch(db);
    unread.forEach(n => {
      const nRef = doc(db, 'users', user.uid, 'notifications', n.id);
      batch.update(nRef, { isRead: true });
    });

    batch.commit().catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: `users/${user.uid}/notifications`,
        operation: 'update',
        requestResourceData: { isRead: true }
      }));
    });
  };

  const handleNotificationClick = (n: any) => {
    if (!n.isRead && user) {
      const nRef = doc(db, 'users', user.uid, 'notifications', n.id);
      updateDoc(nRef, { isRead: true }).catch(() => {});
    }
    
    if (n.sourceEntityId) {
      router.push(`/questions/${n.sourceEntityId}`);
      setIsNotificationsOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto px-4 h-20 flex items-center justify-between gap-4 md:gap-8">
        <div className="flex items-center gap-2">
          {mounted ? (
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden rounded-xl h-11 w-11">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 border-r-0 w-72">
                <SheetHeader className="p-6 border-b">
                  <SheetTitle className="text-left flex items-center gap-2">
                    <BrainCircuit className="h-6 w-6 text-primary" />
                    SmartDoubt Menu
                  </SheetTitle>
                </SheetHeader>
                <div className="p-4 overflow-y-auto h-full">
                  <Sidebar />
                </div>
              </SheetContent>
            </Sheet>
          ) : (
            <Button variant="ghost" size="icon" className="lg:hidden rounded-xl h-11 w-11">
              <Menu className="h-6 w-6" />
            </Button>
          )}

          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-primary p-2 rounded-xl group-hover:rotate-12 transition-transform shadow-lg shadow-primary/20">
              <BrainCircuit className="h-7 w-7 text-primary-foreground" />
            </div>
            <span className="font-headline font-bold text-2xl tracking-tight text-primary hidden sm:inline-block">
              SmartDoubt
            </span>
          </Link>
        </div>

        <form onSubmit={handleSearch} className="flex-1 max-w-2xl relative group hidden md:block">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for questions, topics, or subjects..." 
            className="w-full pl-12 bg-secondary/30 border-border/50 focus:bg-background focus:ring-4 focus:ring-primary/10 transition-all rounded-2xl h-12 text-sm font-medium"
          />
        </form>

        <div className="flex items-center gap-2 md:gap-4">
          <OfflineIndicator />
          <ThemeToggle />
          
          {mounted && (
            <>
              {user ? (
                <>
                  <Popover open={isNotificationsOpen} onOpenChange={(open) => {
                    setIsNotificationsOpen(open);
                    if (open) markAllAsRead();
                  }}>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="icon" className="relative h-11 w-11 rounded-xl bg-secondary/50 hover:bg-secondary">
                        <Bell className="h-5 w-5" />
                        {notifications && notifications.some(n => !n.isRead) && (
                          <span className="absolute top-3 right-3 h-2.5 w-2.5 bg-destructive rounded-full border-2 border-white dark:border-card" />
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-0 rounded-2xl overflow-hidden shadow-2xl" align="end">
                      <div className="bg-primary p-4 flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white">Notifications</h4>
                        {notifications && notifications.some(n => !n.isRead) && (
                          <Button variant="ghost" size="sm" className="h-6 text-[10px] text-white/80 hover:text-white" onClick={markAllAsRead}>
                            Mark all as read
                          </Button>
                        )}
                      </div>
                      <div className="divide-y max-h-80 overflow-y-auto bg-card">
                        {notifications && notifications.length > 0 ? (
                          notifications.map(n => (
                            <div 
                              key={n.id} 
                              onClick={() => handleNotificationClick(n)}
                              className={`p-4 hover:bg-secondary/30 transition-colors cursor-pointer relative ${!n.isRead ? 'bg-primary/5' : ''}`}
                            >
                              {!n.isRead && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}
                              <p className="text-sm font-medium leading-snug mb-1">{n.message}</p>
                              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-tight">
                                {n.createdAt?.toDate?.() ? n.createdAt.toDate().toLocaleTimeString() : 'Recently'}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="p-8 text-center text-muted-foreground text-sm">
                            No new notifications
                          </div>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                  
                  <Link href="/ask" className="hidden md:block">
                    <Button className="flex gap-2 rounded-xl h-12 px-6 bg-accent hover:bg-accent/90 shadow-lg shadow-accent/20 font-bold border-none transition-transform active:scale-95 text-white">
                      <PlusCircle className="h-4 w-4" />
                      Ask Doubt
                    </Button>
                  </Link>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="relative h-12 w-12 rounded-2xl p-0 border-2 border-white dark:border-border shadow-md hover:scale-105 transition-transform">
                        <Avatar className="h-full w-full rounded-2xl">
                          <AvatarImage src={user.photoURL || ''} />
                          <AvatarFallback className="rounded-2xl">{user.displayName?.[0] || 'U'}</AvatarFallback>
                        </Avatar>
                        {profileData?.role === 'teacher' && (
                          <div className="absolute -top-1 -right-1 bg-primary text-white p-1 rounded-full shadow-lg">
                            <ShieldCheck className="h-3 w-3" />
                          </div>
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64 p-2 rounded-2xl">
                      <DropdownMenuLabel className="flex flex-col gap-1 px-2 py-1.5">
                        <span className="text-xs text-muted-foreground">Signed in as</span>
                        <div className="flex items-center justify-between">
                          <span className="font-bold">{profileData?.name || user.displayName}</span>
                          <Badge className="bg-primary/10 text-primary text-[8px] h-4 border-none font-bold px-1.5">
                            {profileData?.role?.toUpperCase() || 'STUDENT'}
                          </Badge>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild className="rounded-lg h-10 cursor-pointer">
                        <Link href="/profile" className="flex items-center gap-2">
                          <UserIcon className="h-4 w-4" />
                          My Profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleLogout} className="text-destructive h-10 rounded-lg font-bold cursor-pointer flex items-center gap-2">
                        <LogOut className="h-4 w-4" />
                        Log out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <Link href="/login">
                  <Button className="rounded-xl font-bold h-12 px-8 bg-primary hover:bg-primary/90 text-white">Sign In</Button>
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
