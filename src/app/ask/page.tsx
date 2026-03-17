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
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Loader2, Send, Info } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFirestore, useUser } from "@/firebase";
import { collection, addDoc, serverTimestamp, updateDoc, doc, increment } from "firebase/firestore";

export default function AskQuestionPage() {
  const { user } = useUser();
  const db = useFirestore();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("science");
  const [tags, setTags] = useState("");
  const { toast } = useToast();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "Auth Required", description: "Please sign in to post questions." });
      router.push('/login');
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
                      onChange={(e) => setTitle(e.target.value)}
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
                    <Label htmlFor="description" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Problem Details</Label>
                    <Textarea 
                      id="description" 
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Explain what exactly you are stuck with. Include formulas, steps you've already tried, or any specific constraints..." 
                      className="min-h-[200px] resize-none rounded-2xl text-base border-2 p-4"
                      required
                    />
                  </div>
                </CardContent>
              </Card>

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
                  disabled={loading}
                  className="rounded-2xl px-12 h-14 bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20 text-lg font-bold flex gap-3 border-none"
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
