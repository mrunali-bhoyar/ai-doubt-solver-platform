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
import { useFirestore, useUser } from "@/firebase";
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment } from "firebase/firestore";
import { useRouter } from "next/navigation";

export function AskQuestionDialog({ 
  open, 
  onOpenChange 
}: { 
  open: boolean; 
  onOpenChange: (val: boolean) => void 
}) {
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("math");
  const [tags, setTags] = useState("");
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "Auth Required", description: "Please sign in to post questions." });
      return;
    }

    setLoading(true);
    try {
      const qRef = await addDoc(collection(db, 'questions'), {
        title,
        description,
        categoryId: category,
        tagIds: tags.split(' ').filter(t => t.startsWith('#')),
        userId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        viewCount: 0,
        upvoteCount: 0,
        downvoteCount: 0,
        answerCount: 0,
        isSolved: false,
        author: {
          name: user.displayName,
          avatar: user.photoURL,
        }
      });

      // Award points (+2 for asking)
      await updateDoc(doc(db, 'users', user.uid), {
        points: increment(2)
      });

      toast({
        title: "Doubt Posted!",
        description: "Successfully added your question. You earned +2 points!",
      });
      onOpenChange(false);
      router.push(`/questions/${qRef.id}`);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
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
            <Input 
              id="title" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. How to solve quadratic equations?" 
              required 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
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
              <Label htmlFor="tags">Tags (start with #)</Label>
              <Input 
                id="tags" 
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="#algebra #calculus" 
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea 
              id="description" 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
                <p className="text-xs text-muted-foreground">Upload feature coming soon (use Storage SDK)</p>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" disabled className="rounded-full">
              Upload
            </Button>
          </div>
        </form>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || !title || !description}
            className="rounded-full px-8 bg-primary hover:bg-primary/90"
          >
            {loading ? <Loader2 className="animate-spin h-4 w-4" /> : "Post Question"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}