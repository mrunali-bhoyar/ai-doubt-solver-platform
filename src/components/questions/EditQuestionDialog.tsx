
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
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Loader2 } from "lucide-react";
import { useFirestore } from "@/firebase";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError, type SecurityRuleContext } from "@/firebase/errors";

interface EditQuestionDialogProps {
  question: any;
  open: boolean;
  onOpenChange: (val: boolean) => void;
}

export function EditQuestionDialog({ 
  question,
  open, 
  onOpenChange 
}: EditQuestionDialogProps) {
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState(question?.title || "");
  const [description, setDescription] = useState(question?.description || "");
  const [category, setCategory] = useState(question?.categoryId || "math");
  const [tags, setTags] = useState(question?.tagIds?.join(" ") || "");
  const { toast } = useToast();
  const db = useFirestore();

  useEffect(() => {
    if (question) {
      setTitle(question.title);
      setDescription(question.description);
      setCategory(question.categoryId);
      setTags(question.tagIds?.join(" ") || "");
    }
  }, [question]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question) return;
    setLoading(true);
    
    const questionUpdate = {
      title,
      description,
      categoryId: category,
      tagIds: tags.split(' ').filter(t => t.startsWith('#')),
      updatedAt: serverTimestamp(),
    };

    updateDoc(doc(db, 'questions', question.id), questionUpdate)
      .then(() => {
        toast({
          title: "Question Updated!",
          description: "Successfully updated your doubt.",
        });
        onOpenChange(false);
      })
      .catch(async (error) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `questions/${question.id}`,
          operation: 'update',
          requestResourceData: questionUpdate
        } satisfies SecurityRuleContext));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-headline flex items-center gap-2">
            <Pencil className="h-6 w-6 text-primary" />
            Edit Question
          </DialogTitle>
          <DialogDescription>
            Update the details of your doubt.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="edit-title">Title</Label>
            <Input 
              id="edit-title" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder="e.g. How to solve quadratic equations?" 
              required 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="edit-category">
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
              <Label htmlFor="edit-tags">Tags (start with #)</Label>
              <Input 
                id="edit-tags" 
                value={tags} 
                onChange={(e) => setTags(e.target.value)} 
                placeholder="#algebra #calculus" 
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">Description</Label>
            <Textarea 
              id="edit-description" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              placeholder="Update your problem statement here..." 
              className="min-h-[150px] resize-none"
              required
            />
          </div>
        </form>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading}
            className="rounded-full px-8 bg-primary hover:bg-primary/90"
          >
            {loading ? <Loader2 className="animate-spin h-4 w-4" /> : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
