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
import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Image as ImageIcon, Loader2, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { useFirestore, useUser, useStorage } from "@/firebase";
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { checkQuestionQuality, type CheckQuestionQualityOutput } from "@/ai/flows/check-question-quality-flow";
import { Badge } from "@/components/ui/badge";
import { VoiceInput } from "./VoiceInput";
import { ImageOCRScanner } from "./ImageOCRScanner";

export function AskQuestionDialog({ 
  open, 
  onOpenChange 
}: { 
  open: boolean; 
  onOpenChange: (val: boolean) => void 
}) {
  const [loading, setLoading] = useState(false);
  const [checkingQuality, setCheckingQuality] = useState(false);
  const [qualityFeedback, setQualityFeedback] = useState<CheckQuestionQualityOutput | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("math");
  const [tags, setTags] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { toast } = useToast();
  const db = useFirestore();
  const storage = useStorage();
  const { user } = useUser();
  const router = useRouter();

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setImages(prev => [...prev, ...newFiles]);
      const newPreviews = newFiles.map(file => URL.createObjectURL(file));
      setPreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleCheckQuality = async () => {
    if (!title || !description) return;
    setCheckingQuality(true);
    try {
      const feedback = await checkQuestionQuality({ title, description });
      setQualityFeedback(feedback);
    } catch (error) {
      toast({ variant: "destructive", title: "AI Unavailable", description: "Could not perform quality check." });
    } finally {
      setCheckingQuality(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "Auth Required", description: "Please sign in to post questions." });
      return;
    }

    if (qualityFeedback && !qualityFeedback.isAcceptable) {
      toast({ variant: "destructive", title: "Quality Alert", description: "Please improve your doubt clarity first." });
      return;
    }

    setLoading(true);
    try {
      // 1. Upload Images
      const imageURLs: string[] = [];
      for (const image of images) {
        const imageRef = ref(storage, `questions/${user.uid}/${Date.now()}_${image.name}`);
        const snapshot = await uploadBytes(imageRef, image);
        const url = await getDownloadURL(snapshot.ref);
        imageURLs.push(url);
      }

      // 2. Save Question
      const qRef = await addDoc(collection(db, 'questions'), {
        title,
        description,
        imageURLs,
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
      <DialogContent className="sm:max-w-[600px] rounded-3xl overflow-y-auto max-h-[90vh]">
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
              onChange={(e) => {
                setTitle(e.target.value);
                setQualityFeedback(null);
              }}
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
            <div className="flex items-center justify-between">
              <Label htmlFor="description">Description</Label>
              <div className="flex flex-wrap items-center gap-2">
                <ImageOCRScanner 
                  onExtraction={(text) => {
                    setDescription(prev => prev ? `${prev}\n\n[Scan]: ${text}` : text);
                    setQualityFeedback(null);
                  }}
                />
                <VoiceInput 
                  onTranscription={(text) => {
                    setDescription(prev => prev ? `${prev} ${text}` : text);
                    setQualityFeedback(null);
                  }} 
                />
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleCheckQuality}
                  disabled={checkingQuality || !title || !description}
                  className="h-8 text-[10px] font-bold text-primary bg-primary/5 hover:bg-primary/10 rounded-full px-3"
                >
                  {checkingQuality ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Sparkles className="h-3 w-3 mr-1" />}
                  Quality Check
                </Button>
              </div>
            </div>
            <Textarea 
              id="description" 
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setQualityFeedback(null);
              }}
              placeholder="Paste your question details or problem statement here..." 
              className="min-h-[150px] resize-none"
              required
            />
          </div>

          {qualityFeedback && (
            <div className={`p-4 rounded-xl border-2 ${qualityFeedback.isAcceptable ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
              <div className="flex items-start gap-3">
                {qualityFeedback.isAcceptable ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <AlertCircle className="h-5 w-5 text-orange-600" />}
                <div className="space-y-1">
                  <p className="text-xs font-bold">{qualityFeedback.score}% Clarity Score</p>
                  <p className="text-[10px] text-muted-foreground">{qualityFeedback.feedback}</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Attachments</Label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-between p-4 border-2 border-dashed border-border rounded-xl bg-secondary/10 group hover:border-primary/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <ImageIcon className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
                <div className="text-sm">
                  <p className="font-semibold">Add images</p>
                  <p className="text-xs text-muted-foreground">Upload formulas or diagrams</p>
                </div>
              </div>
              <Input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageChange} 
                multiple 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            {previews.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-4">
                {previews.map((src, index) => (
                  <div key={src} className="relative aspect-square rounded-lg overflow-hidden border group">
                    <Image src={src} alt="Preview" fill className="object-cover" />
                    <button 
                      type="button" 
                      onClick={() => removeImage(index)}
                      className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || !title || !description || checkingQuality || (qualityFeedback !== null && !qualityFeedback.isAcceptable)}
            className="rounded-full px-8 bg-primary hover:bg-primary/90"
          >
            {loading ? <Loader2 className="animate-spin h-4 w-4" /> : "Post Question"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
