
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
import { useState, useRef, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Image as ImageIcon, Loader2, X, AlertCircle, CheckCircle2, Globe, Lock, Users, PlusCircle, ShieldAlert } from "lucide-react";
import { useFirestore, useUser, useStorage, useCollection, useMemoFirebase } from "@/firebase";
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment, query, where } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { checkQuestionQuality, type CheckQuestionQualityOutput } from "@/ai/flows/check-question-quality-flow";
import { moderateContent } from "@/ai/flows/content-moderation-flow";
import { detectDifficulty } from "@/ai/flows/detect-difficulty-flow";
import { predictSolveTime } from "@/ai/flows/predict-solve-time-flow";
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
  const [privacy, setPrivacy] = useState<string>("public");
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { toast } = useToast();
  const db = useFirestore();
  const storage = useStorage();
  const { user } = useUser();
  const router = useRouter();
  const params = useParams();

  // If we're already on a group page, default to that group
  useEffect(() => {
    if (params.groupId && typeof params.groupId === 'string') {
      setPrivacy(params.groupId);
    }
  }, [params.groupId]);

  const groupsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, 'groups'), where('memberIds', 'array-contains', user.uid));
  }, [db, user]);

  const { data: myGroups } = useCollection(groupsQuery);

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
      // 1. AI Content Moderation Check
      const moderationResult = await moderateContent({ 
        text: `${title}\n${description}`, 
        contentType: 'question' 
      });

      if (!moderationResult.isSafe) {
        toast({
          variant: "destructive",
          title: "Content Policy Violation",
          description: moderationResult.reason || "This content was flagged by AI as spam or abuse.",
        });
        setLoading(false);
        return;
      }

      // 2. AI Question Analysis
      let difficulty = 'medium';
      let estimatedSolveTime = 10;
      try {
        const [diffResult, timeResult] = await Promise.all([
          detectDifficulty({ title, description }),
          predictSolveTime({ title, description })
        ]);
        difficulty = diffResult.difficulty;
        estimatedSolveTime = timeResult.estimatedMinutes;
      } catch (err) {
        console.warn("AI Analysis failed", err);
      }

      // 3. Process Images
      const imageURLs: string[] = [];
      for (const image of images) {
        const imageRef = ref(storage, `questions/${user.uid}/${Date.now()}_${image.name}`);
        const snapshot = await uploadBytes(imageRef, image);
        const url = await getDownloadURL(snapshot.ref);
        imageURLs.push(url);
      }

      // 4. Save to Firestore
      const qRef = await addDoc(collection(db, 'questions'), {
        title,
        description,
        imageURLs,
        categoryId: category,
        difficulty,
        estimatedSolveTime,
        tagIds: tags.split(' ').filter(t => t.startsWith('#')),
        userId: user.uid,
        groupId: privacy === "public" ? null : privacy,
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

      await updateDoc(doc(db, 'users', user.uid), {
        points: increment(2)
      });

      toast({
        title: privacy === "public" ? "Doubt Posted!" : "Private Group Doubt Posted!",
        description: `Time to solve: ~${estimatedSolveTime}m. Difficulty: ${difficulty}.`,
      });
      onOpenChange(false);
      router.push(`/questions/${qRef.id}`);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] rounded-[2.5rem] overflow-y-auto max-h-[90vh] border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-headline flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-xl">
              <PlusCircle className="h-6 w-6 text-primary" />
            </div>
            Ask a Doubt
          </DialogTitle>
          <DialogDescription>
            Post to the community or your private school groups.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-3">
            <Label htmlFor="privacy" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Privacy Scope</Label>
            <Select value={privacy} onValueChange={setPrivacy}>
              <SelectTrigger id="privacy" className="rounded-xl border-2 h-12">
                <SelectValue placeholder="Select Visibility" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="public">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-primary" />
                    <span>Public Feed (Everyone)</span>
                  </div>
                </SelectItem>
                {myGroups?.map(group => (
                  <SelectItem key={group.id} value={group.id}>
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-accent" />
                      <span>{group.name} (Private)</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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
              className="rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="category" className="rounded-xl">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="math">Mathematics</SelectItem>
                  <SelectItem value="science">Science</SelectItem>
                  <SelectItem value="programming">Programming</SelectItem>
                  <SelectItem value="languages">Languages</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags</Label>
              <Input 
                id="tags" 
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="#algebra #calculus" 
                className="rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="description">Details</Label>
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
                  className="h-8 text-[10px] font-bold text-primary bg-primary/5 hover:bg-primary/10 rounded-full px-3 border border-primary/20"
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
              className="min-h-[150px] resize-none rounded-xl"
              required
            />
          </div>

          {qualityFeedback && (
            <div className={`p-4 rounded-xl border-2 animate-in fade-in slide-in-from-top-2 ${qualityFeedback.isAcceptable ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
              <div className="flex items-start gap-3">
                {qualityFeedback.isAcceptable ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <AlertCircle className="h-5 w-5 text-orange-600" />}
                <div className="space-y-1">
                  <p className="text-xs font-bold">{qualityFeedback.score}% Quality Score</p>
                  <p className="text-[10px] text-muted-foreground">{qualityFeedback.feedback}</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Attachments</Label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-between p-6 border-2 border-dashed border-border rounded-2xl bg-secondary/10 group hover:border-primary/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <ImageIcon className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
                <div className="text-sm">
                  <p className="font-semibold">Add diagrams</p>
                  <p className="text-xs text-muted-foreground">Upload formulas or photos</p>
                </div>
              </div>
              <input 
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
                  <div key={src} className="relative aspect-square rounded-xl overflow-hidden border group shadow-sm">
                    <Image src={src} alt="Preview" fill className="object-cover" />
                    <button 
                      type="button" 
                      onClick={() => removeImage(index)}
                      className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full hover:bg-black/70 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        <DialogFooter className="gap-2">
          <div className="flex-1 flex items-center gap-2 opacity-60">
             <ShieldAlert className="h-3.5 w-3.5" />
             <span className="text-[9px] font-bold uppercase">AI Integrity & Solving Time Prediction Enabled</span>
          </div>
          <Button variant="ghost" className="rounded-xl h-12 font-bold" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || !title || !description || checkingQuality || (qualityFeedback !== null && !qualityFeedback.isAcceptable)}
            className="rounded-xl px-10 h-12 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 font-bold"
          >
            {loading ? <Loader2 className="animate-spin h-5 w-5" /> : "Post Doubt"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
