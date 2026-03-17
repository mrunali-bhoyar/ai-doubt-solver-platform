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
import { Sparkles, Image as ImageIcon, Loader2, Send, Info } from "lucide-react";
import { useRouter } from "next/navigation";

export default function AskQuestionPage() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulate API call for question posting
    setTimeout(() => {
      setLoading(false);
      toast({
        title: "Doubt Posted!",
        description: "Successfully added your question. AI is now preparing a solution.",
      });
      router.push('/');
    }, 2000);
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
                      placeholder="e.g. How to balance a complex chemical redox equation?" 
                      required 
                      className="h-14 rounded-2xl text-lg border-2 focus:border-primary/50 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label htmlFor="category" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Category</Label>
                      <Select defaultValue="science">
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
                        placeholder="#chemistry #reaction #help" 
                        className="h-14 rounded-2xl border-2"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="description" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Problem Details</Label>
                    <Textarea 
                      id="description" 
                      placeholder="Explain what exactly you are stuck with. Include formulas, steps you've already tried, or any specific constraints..." 
                      className="min-h-[200px] resize-none rounded-2xl text-base border-2 p-4"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-primary/20 rounded-3xl bg-primary/5 group hover:border-primary hover:bg-white transition-all cursor-pointer">
                      <ImageIcon className="h-10 w-10 text-primary mb-2 group-hover:scale-110 transition-transform" />
                      <p className="font-bold text-sm">Upload Photo</p>
                      <p className="text-[10px] text-muted-foreground">OCR will read text from image</p>
                    </div>
                    <div className="p-6 bg-secondary/20 rounded-3xl space-y-3">
                       <div className="flex items-center gap-2 text-primary">
                         <Info className="h-4 w-4" />
                         <span className="text-xs font-bold uppercase tracking-wider">Community Tip</span>
                       </div>
                       <p className="text-[11px] text-muted-foreground leading-relaxed">
                         Questions with clear titles and specific details get answered 3x faster than vague ones.
                       </p>
                    </div>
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