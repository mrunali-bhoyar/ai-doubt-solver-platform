
"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Loader2, Send, Image as ImageIcon, X, AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFirestore, useUser, useStorage, useDoc, useMemoFirebase } from "@/firebase";
import { collection, addDoc, serverTimestamp, updateDoc, doc, increment } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import Image from "next/image";
import { checkQuestionQuality, type CheckQuestionQualityOutput } from "@/ai/flows/check-question-quality-flow";
import { moderateContent } from "@/ai/flows/content-moderation-flow";
import { detectDifficulty } from "@/ai/flows/detect-difficulty-flow";
import { predictSolveTime } from "@/ai/flows/predict-solve-time-flow";
import { Badge } from "@/components/ui/badge";
import { VoiceInput } from "@/components/questions/VoiceInput";
import { ImageOCRScanner } from "@/components/questions/ImageOCRScanner";
import { format, parseISO, differenceInDays } from "date-fns";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError, type SecurityRuleContext } from "@/firebase/errors";

export default function AskQuestionPage() {
  const { user } = useUser();
  const db = useFirestore();
  const storage = useStorage();
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profile } = useDoc(userDocRef);

  const [loading, setLoading] = useState(false);
  const [checkingQuality, setCheckingQuality] = useState(false);
  const [qualityFeedback, setQualityFeedback] = useState<CheckQuestionQualityOutput | null>(null);
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("science");
  const [tags, setTags] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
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
    if (!title || !description) {
      toast({ title: "Details Required", description: "Please fill in the title and description first." });
      return;
    }
    setCheckingQuality(true);
    try {
      const feedback = await checkQuestionQuality({ title, description });
      setQualityFeedback(feedback);
      if (feedback.isAcceptable) {
        toast({ title: "Looks Good!", description: "AI suggests this doubt is clear and ready to be posted." });
      } else {
        toast({ variant: "destructive", title: "Improvements Needed", description: "AI found some issues with your question clarity." });
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Quality Check Failed", description: "AI agent is unavailable. You can still try to post." });
    } finally {
      setCheckingQuality(false);
    }
  };

  const handleStreakUpdate = async () => {
    if (!user || !profile) return;

    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    const lastQDateStr = profile.lastQuestionDate;

    if (lastQDateStr === todayStr) return; // Already posted today

    let newQStreak = 1;
    let bonus = 0;

    if (lastQDateStr) {
      const lastQ = parseISO(lastQDateStr);
      const diff = differenceInDays(today, lastQ);
      if (diff === 1) {
        newQStreak = (profile.questionStreak || 0) + 1;
        if (newQStreak % 5 === 0) bonus = 50; // Consistency bonus
      }
    }

    const userUpdate = {
      questionStreak: newQStreak,
      lastQuestionDate: todayStr,
      points: increment(2 + bonus)
    };

    updateDoc(doc(db, 'users', user.uid), userUpdate)
      .catch(async (error) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `users/${user.uid}`,
          operation: 'update',
          requestResourceData: userUpdate
        } satisfies SecurityRuleContext));
      });

    if (bonus > 0) {
      toast({ title: "Consistency Bonus!", description: `You've asked questions for ${newQStreak} days straight! Earned +${bonus} points.` });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "Auth Required", description: "Please sign in to post questions." });
      router.push('/login');
      return;
    }

    if (qualityFeedback && !qualityFeedback.isAcceptable) {
      toast({ variant: "destructive", title: "Quality Alert", description: "Please address the AI feedback before posting." });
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
          title: "Content Flagged",
          description: moderationResult.reason || "This content violates our community guidelines (Spam/Abuse/Irrelevant).",
        });
        setLoading(false);
        return;
      }

      // 2. AI Question Analysis (Difficulty + Solve Time)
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
        console.warn("AI Analysis failed, defaulting to medium/10m", err);
      }

      // 3. Upload Images to Storage
      const imageURLs: string[] = [];
      for (const image of images) {
        const imageRef = ref(storage, `questions/${user.uid}/${Date.now()}_${image.name}`);
        const snapshot = await uploadBytes(imageRef, image);
        const url = await getDownloadURL(snapshot.ref);
        imageURLs.push(url);
      }

      // 4. Save Question to Firestore
      const questionData = {
        title,
        description,
        imageURLs,
        categoryId: category,
        difficulty,
        estimatedSolveTime,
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
      };

      addDoc(collection(db, 'questions'), questionData)
        .then((qRef) => {
          // 5. Update streak and points
          handleStreakUpdate();
          toast({
            title: "Doubt Posted!",
            description: `Difficulty: ${difficulty}. Estimated time: ${estimatedSolveTime}m`,
          });
          router.push(`/questions/${qRef.id}`);
        })
        .catch(async (error) => {
          setLoading(false);
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: 'questions',
            operation: 'create',
            requestResourceData: questionData
          } satisfies SecurityRuleContext));
        });

    } catch (error: any) {
      setLoading(false);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-9">
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="space-y-2">
              <h1 className="text-4xl font-headline font-bold text-primary flex items-center gap-3">
                <Sparkles className="h-8 w-8 text-accent" />
                Ask a Professional Doubt
              </h1>
              <p className="text-muted-foreground">Get help from AI and top solvers in the community within minutes.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden">
                <CardHeader className="bg-primary/5 p-8 border-b">
                   <CardTitle className="text-xl">Describe your Problem</CardTitle>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                  <div className="space-y-3">
                    <Label htmlFor="title" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Question Title</Label>
                    <Input 
                      id="title" 
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        setQualityFeedback(null);
                      }}
                      placeholder="e.g. How to balance a complex chemical redox equation?" 
                      required 
                      className="h-14 rounded-2xl text-lg border-2 focus:border-primary/50 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label htmlFor="category" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Category</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger id="category" className="h-14 rounded-2xl border-2">
                          <SelectValue placeholder="Select Subject" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="math">Mathematics</SelectItem>
                          <SelectItem value="science">Science / Chemistry</SelectItem>
                          <SelectItem value="programming">Computer Science</SelectItem>
                          <SelectItem value="languages">Literature & Languages</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="tags" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Search Tags</Label>
                      <Input 
                        id="tags" 
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                        placeholder="#chemistry #reaction #help" 
                        className="h-14 rounded-2xl border-2"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="description" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Problem Details</Label>
                      <div className="flex flex-wrap items-center gap-2">
                        <ImageOCRScanner 
                          onExtraction={(text) => {
                            setDescription(prev => prev ? `${prev}\n\n[Extracted from Image]:\n${text}` : text);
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
                          variant="outline" 
                          size="sm" 
                          onClick={handleCheckQuality}
                          disabled={checkingQuality || !title || !description}
                          className="rounded-full text-[10px] font-bold h-8 bg-primary/5 hover:bg-primary/10 border-primary/20"
                        >
                          {checkingQuality ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <Sparkles className="h-3 w-3 mr-2" />}
                          Check Quality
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
                      placeholder="Explain what exactly you are stuck with. Include formulas, steps you've already tried, or any specific constraints..." 
                      className="min-h-[200px] resize-none rounded-2xl text-base border-2 p-4"
                      required
                    />
                  </div>

                  {qualityFeedback && (
                    <div className={`p-6 rounded-2xl border-2 animate-in fade-in slide-in-from-top-4 ${qualityFeedback.isAcceptable ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
                      <div className="flex items-start gap-4">
                        {qualityFeedback.isAcceptable ? (
                          <CheckCircle2 className="h-6 w-6 text-green-600 shrink-0" />
                        ) : (
                          <AlertCircle className="h-6 w-6 text-orange-600 shrink-0" />
                        )}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className={`text-sm font-bold ${qualityFeedback.isAcceptable ? 'text-green-800' : 'text-orange-800'}`}>
                              AI Quality Assessment: {qualityFeedback.score}%
                            </h4>
                            <Badge variant="outline" className={qualityFeedback.isAcceptable ? 'bg-green-100 text-green-700 border-green-300' : 'bg-orange-100 text-orange-700 border-orange-300'}>
                              {qualityFeedback.isAcceptable ? 'Ready' : 'Improvement Needed'}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground italic leading-relaxed">
                            {qualityFeedback.feedback}
                          </p>
                          {qualityFeedback.suggestions.length > 0 && (
                            <ul className="list-disc pl-4 space-y-1">
                              {qualityFeedback.suggestions.map((s, i) => (
                                <li key={i} className="text-[11px] font-medium text-slate-700">{s}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Reference Photos</Label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-border rounded-2xl p-8 flex flex-col items-center justify-center gap-3 hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group"
                    >
                      <div className="bg-secondary p-3 rounded-full group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-bold">Click to upload photos</p>
                        <p className="text-xs text-muted-foreground">Support for diagrams, equations, and code snippets</p>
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
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                        {previews.map((src, index) => (
                          <div key={src} className="relative aspect-square rounded-xl overflow-hidden border group">
                            <Image 
                              src={src} 
                              alt="Preview" 
                              fill 
                              className="object-cover"
                              data-ai-hint="academic document"
                            />
                            <button 
                              type="button"
                              onClick={() => removeImage(index)}
                              className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-center justify-between p-4 bg-secondary/20 rounded-2xl border border-border">
                <div className="flex items-center gap-3">
                  <ShieldAlert className="h-5 w-5 text-primary" />
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">AI Moderation & Analysis Active: Difficulty and solving time will be predicted.</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-4">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => router.back()}
                  className="rounded-xl px-8 h-14 font-bold"
                >
                  Discard
                </Button>
                <Button 
                  type="submit" 
                  disabled={loading || checkingQuality || (qualityFeedback !== null && !qualityFeedback.isAcceptable)}
                  className="rounded-2xl px-12 h-14 bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20 text-lg font-bold flex gap-3 border-none disabled:opacity-50"
                >
                  {loading ? <Loader2 className="animate-spin h-5 w-5" /> : (
                    <>
                      Post Question
                      <Send className="h-5 w-5" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
