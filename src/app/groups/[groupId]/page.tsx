"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionCard } from "@/components/questions/QuestionCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Share2, 
  Loader2, 
  ShieldCheck, 
  PlusCircle, 
  HelpCircle,
  FileText,
  Lock,
  AlertCircle
} from "lucide-react";
import { use, useState } from "react";
import { useFirestore, useUser, useDoc, useCollection, useMemoFirebase } from "@/firebase";
import { doc, query, collection, where, orderBy } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { AskQuestionDialog } from "@/components/questions/AskQuestionDialog";

export default function GroupDetailPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = use(params);
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const [isAskOpen, setIsAskOpen] = useState(false);

  const groupRef = useMemoFirebase(() => doc(db, 'groups', groupId), [db, groupId]);
  const { data: group, isLoading: loadingGroup } = useDoc(groupRef);

  const questionsQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'questions'),
      where('groupId', '==', groupId),
      orderBy('createdAt', 'desc')
    );
  }, [db, groupId]);

  const { data: questions, isLoading: loadingQuestions, error: questionsError } = useCollection(questionsQuery);

  const handleCopyInvite = () => {
    if (!group) return;
    navigator.clipboard.writeText(group.inviteCode);
    toast({ title: "Code Copied!", description: "Share this invite code with your classmates." });
  };

  if (loadingGroup) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>;
  if (!group) return <div className="p-20 text-center">Group not found.</div>;

  const isMember = user && group.memberIds.includes(user.uid);

  if (!isMember) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-8 bg-[#F4F5FB]">
          <Card className="max-w-md w-full p-8 text-center space-y-6 rounded-[2.5rem] border-none shadow-2xl">
            <div className="bg-destructive/10 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto">
              <Lock className="h-8 w-8 text-destructive" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-headline font-bold">Access Denied</h2>
              <p className="text-muted-foreground text-sm">This is a private group. You must join via an invite code to see its content.</p>
            </div>
            <Button asChild className="w-full rounded-xl h-12 font-bold"><a href="/groups">Go to Groups</a></Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5FB]">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-9 space-y-8">
          <Card className="border-none shadow-sm rounded-[2.5rem] bg-white overflow-hidden">
             <div className="h-32 bg-gradient-to-r from-primary to-indigo-600 relative">
                <div className="absolute top-4 left-6 flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 text-white text-[10px] font-bold uppercase tracking-widest">
                   <ShieldCheck className="h-3 w-3" />
                   Private Community
                </div>
             </div>
             <CardContent className="px-8 pb-8 -mt-12 relative">
                <div className="flex flex-col md:flex-row items-end justify-between gap-6">
                   <div className="flex flex-col md:flex-row items-end gap-6">
                      <div className="h-24 w-24 bg-white rounded-3xl shadow-xl flex items-center justify-center border-4 border-white">
                         <Users className="h-10 w-10 text-primary" />
                      </div>
                      <div className="pb-2">
                         <h1 className="text-3xl font-headline font-bold text-slate-800">{group.name}</h1>
                         <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                            {group.description || 'Exclusive academic space for verified members.'}
                         </p>
                      </div>
                   </div>
                   <div className="flex gap-2 pb-2">
                      <Button variant="outline" className="rounded-xl font-bold gap-2" onClick={handleCopyInvite}>
                         <Share2 className="h-4 w-4" />
                         Code: {group.inviteCode}
                      </Button>
                      <Button className="rounded-xl font-bold gap-2 shadow-lg shadow-primary/20" onClick={() => setIsAskOpen(true)}>
                         <PlusCircle className="h-4 w-4" />
                         Ask Group Doubt
                      </Button>
                   </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-10">
                   {[
                     { label: "Internal Doubts", value: questions?.length || 0, icon: HelpCircle },
                     { label: "Total Members", value: group.memberIds.length, icon: Users },
                     { label: "Study Files", value: 0, icon: FileText },
                     { label: "Trust Score", value: "High", icon: ShieldCheck },
                   ].map(stat => (
                      <div key={stat.label} className="bg-secondary/20 p-4 rounded-2xl border border-border/50">
                         <div className="bg-white p-2 rounded-xl w-fit shadow-sm mb-3">
                            <stat.icon className="h-4 w-4 text-primary" />
                         </div>
                         <p className="text-xl font-headline font-bold">{stat.value}</p>
                         <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">{stat.label}</p>
                      </div>
                   ))}
                </div>
             </CardContent>
          </Card>

          <div className="space-y-6">
             <div className="flex items-center justify-between px-2">
                <h2 className="text-2xl font-headline font-bold">Group Feed</h2>
                <Badge variant="outline" className="rounded-full border-primary/20 text-primary font-bold">
                   Members-Only Access
                </Badge>
             </div>

             <div className="space-y-4">
                {loadingQuestions ? (
                   <div className="flex justify-center py-20"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>
                ) : questionsError ? (
                   <div className="text-center py-20 bg-white rounded-[2.5rem] border-2 border-destructive/20 text-destructive p-8 space-y-2">
                      <AlertCircle className="h-10 w-10 mx-auto opacity-50" />
                      <h3 className="font-headline font-bold">Group Index Required</h3>
                      <p className="text-xs italic opacity-70">A private index for this group's feed is being prepared by Firestore.</p>
                   </div>
                ) : questions && questions.length > 0 ? (
                   questions.map(q => <QuestionCard key={q.id} question={q} />)
                ) : (
                   <div className="text-center py-20 bg-white rounded-[2.5rem] border-2 border-dashed space-y-4">
                      <HelpCircle className="h-12 w-12 text-muted-foreground/30 mx-auto" />
                      <div className="space-y-1">
                         <h3 className="font-bold text-lg">No internal doubts yet</h3>
                         <p className="text-sm text-muted-foreground">Start the conversation by asking a private question!</p>
                      </div>
                      <Button variant="outline" className="rounded-xl font-bold" onClick={() => setIsAskOpen(true)}>Post First Question</Button>
                   </div>
                )}
             </div>
          </div>
        </main>
      </div>

      <AskQuestionDialog 
        open={isAskOpen} 
        onOpenChange={setIsAskOpen} 
      />
    </div>
  );
}