"use client";

import { Sparkles, Image as ImageIcon, Link as LinkIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { useState } from "react";
import { AskQuestionDialog } from "./AskQuestionDialog";

export function AskQuestionHero() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Card className="border-none shadow-sm">
        <CardContent className="p-4 flex gap-4 items-center">
          <Avatar className="h-12 w-12 border-2 border-primary/10">
            <AvatarImage src={PlaceHolderImages.find(img => img.id === 'user1')?.imageUrl} />
            <AvatarFallback>U</AvatarFallback>
          </Avatar>
          
          <button 
            onClick={() => setIsOpen(true)}
            className="flex-1 bg-secondary/30 hover:bg-secondary/50 text-muted-foreground text-left px-6 py-3 rounded-full transition-all text-sm font-medium"
          >
            What is your doubt? Ask anything...
          </button>

          <div className="flex gap-2">
            <Button size="icon" variant="ghost" className="rounded-full hover:bg-primary/10 hover:text-primary">
              <ImageIcon className="h-5 w-5" />
            </Button>
            <Button size="icon" variant="ghost" className="rounded-full hover:bg-primary/10 hover:text-primary">
              <Sparkles className="h-5 w-5" />
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <AskQuestionDialog open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
}
