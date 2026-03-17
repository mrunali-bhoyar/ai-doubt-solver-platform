"use client";

import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Image as ImageIcon, Loader2 } from "lucide-react";

export function AskQuestionDialog({ 
  open, 
  onOpenChange 
}: { 
  open: boolean; 
  onOpenChange: (val: boolean) => void 
}) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      onOpenChange(false);
      toast({
        title: "Question Posted!",
        description: "You've earned +2 points. AI is generating an answer...",
      });
    }, 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-headline flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            Ask a Question
          </DialogTitle>
          <DialogDescription>
            Provide details about your doubt. Our community and AI will help you solve it.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" placeholder="e.g. How to solve quadratic equations?" required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select defaultValue="math">
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="math">Mathematics</SelectItem>
                  <SelectItem value="science">Science</SelectItem>
                  <SelectItem value="programming">Programming</SelectItem>
                  <SelectItem value="languages">Languages</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags</Label>
              <Input id="tags" placeholder="#algebra #calculus" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea 
              id="description" 
              placeholder="Paste your question details or problem statement here..." 
              className="min-h-[150px] resize-none"
              required
            />
          </div>

          <div className="flex items-center justify-between p-4 border-2 border-dashed border-border rounded-xl bg-secondary/10 group hover:border-primary/50 transition-colors">
            <div className="flex items-center gap-3">
              <ImageIcon className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
              <div className="text-sm">
                <p className="font-semibold">Add image</p>
                <p className="text-xs text-muted-foreground">Upload a photo of your question</p>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" className="rounded-full">
              Upload
            </Button>
          </div>
        </form>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading}
            className="rounded-full px-8 bg-primary hover:bg-primary/90"
          >
            {loading ? <Loader2 className="animate-spin h-4 w-4" /> : "Post Question"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
