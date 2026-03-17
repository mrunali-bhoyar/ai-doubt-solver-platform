"use client";

import { Search, Bell, Menu, PlusCircle, BrainCircuit } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import Link from "next/link";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export function Navbar() {
  const notifications = [
    { id: 1, text: "Someone answered your math doubt!", time: "2m ago" },
    { id: 2, text: "Your answer reached 10 upvotes!", time: "1h ago" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto px-4 h-20 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-primary p-2 rounded-xl group-hover:rotate-12 transition-transform shadow-lg shadow-primary/20">
              <BrainCircuit className="h-7 w-7 text-primary-foreground" />
            </div>
            <span className="font-headline font-bold text-2xl tracking-tight text-primary hidden lg:inline-block">
              SmartDoubt AI
            </span>
          </Link>
        </div>

        <div className="flex-1 max-w-2xl relative group hidden sm:block">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input 
            placeholder="Search for questions, topics, or subjects..." 
            className="w-full pl-12 bg-white/50 border-border/50 focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all rounded-2xl h-12 text-sm font-medium"
          />
        </div>

        <div className="flex items-center gap-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-11 w-11 rounded-xl bg-secondary/50 hover:bg-secondary">
                <Bell className="h-5 w-5" />
                <span className="absolute top-3 right-3 h-2.5 w-2.5 bg-destructive rounded-full border-2 border-white" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 rounded-2xl overflow-hidden" align="end">
              <div className="bg-primary p-4">
                <h4 className="text-sm font-bold text-white">Notifications</h4>
              </div>
              <div className="divide-y max-h-80 overflow-y-auto">
                {notifications.map(n => (
                  <div key={n.id} className="p-4 hover:bg-secondary/30 transition-colors cursor-pointer">
                    <p className="text-sm font-medium">{n.text}</p>
                    <span className="text-[10px] text-muted-foreground font-bold">{n.time}</span>
                  </div>
                ))}
              </div>
              <div className="p-2 border-t text-center">
                <Button variant="ghost" size="sm" className="text-[11px] font-bold text-primary w-full">View All Notifications</Button>
              </div>
            </PopoverContent>
          </Popover>
          
          <Link href="/ask">
            <Button className="hidden md:flex gap-2 rounded-xl h-12 px-6 bg-accent hover:bg-accent/90 shadow-lg shadow-accent/20 font-bold border-none transition-transform active:scale-95">
              <PlusCircle className="h-4 w-4" />
              Ask Question
            </Button>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-12 w-12 rounded-2xl p-0 border-2 border-white shadow-md hover:scale-105 transition-transform">
                <Avatar className="h-full w-full rounded-2xl">
                  <AvatarImage src={PlaceHolderImages.find(img => img.id === 'user1')?.imageUrl} />
                  <AvatarFallback className="rounded-2xl">SD</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-2 rounded-2xl">
              <div className="px-3 py-4 bg-primary/5 rounded-xl mb-2">
                <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Reputation</p>
                <p className="text-xl font-headline font-bold">1,240 pts</p>
                <div className="h-1.5 w-full bg-secondary rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-primary w-3/4 rounded-full" />
                </div>
              </div>
              <DropdownMenuLabel className="text-xs text-muted-foreground">Account Settings</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="rounded-lg h-10 cursor-pointer">
                <Link href="/profile">My Profile & Badges</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="rounded-lg h-10 cursor-pointer">
                <Link href="/my-questions">My Doubts</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="rounded-lg h-10 cursor-pointer">
                <Link href="/saved">Bookmarked</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive h-10 rounded-lg font-bold cursor-pointer">Log out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}