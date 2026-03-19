"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Users, 
  Plus, 
  Key, 
  Search, 
  Loader2, 
  ChevronRight, 
  ShieldCheck,
  School
} from "lucide-react";
import { useState } from "react";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import { collection, addDoc, serverTimestamp, query, where, getDocs, updateDoc, arrayUnion, doc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError, type SecurityRuleContext } from "@/firebase/errors";

export default function GroupsPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const groupsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, 'groups'), where('memberIds', 'array-contains', user.uid));
  }, [db, user]);

  const { data: myGroups, isLoading } = useCollection(groupsQuery);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const groupData = {
      name: newName,
      description: newDesc,
      inviteCode,
      createdBy: user.uid,
      memberIds: [user.uid],
      createdAt: serverTimestamp(),
    };
    
    addDoc(collection(db, 'groups'), groupData)
      .then((docRef) => {
        toast({
          title: "Group Created!",
          description: `Invite Code: ${inviteCode}. Share this with your classmates.`,
        });
        router.push(`/groups/${docRef.id}`);
      })
      .catch(async (error) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: 'groups',
          operation: 'create',
          requestResourceData: groupData
        } satisfies SecurityRuleContext));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !joinCode) return;
    setLoading(true);
    
    try {
      const q = query(collection(db, 'groups'), where('inviteCode', '==', joinCode.toUpperCase()));
      const snap = await getDocs(q);
      
      if (snap.empty) {
        toast({ variant: "destructive", title: "Invalid Code", description: "No group found with this invite code." });
        setLoading(false);
      } else {
        const groupDoc = snap.docs[0];
        if (groupDoc.data().memberIds.includes(user.uid)) {
          toast({ title: "Already a Member", description: "You are already in this group." });
          router.push(`/groups/${groupDoc.id}`);
          setLoading(false);
        } else {
          const updateData = { memberIds: arrayUnion(user.uid) };
          updateDoc(groupDoc.ref, updateData)
            .then(() => {
              toast({ title: "Joined Group!", description: `Welcome to ${groupDoc.data().name}.` });
              router.push(`/groups/${groupDoc.id}`);
            })
            .catch(async (err) => {
              errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: groupDoc.ref.path,
                operation: 'update',
                requestResourceData: updateData
              } satisfies SecurityRuleContext));
            })
            .finally(() => setLoading(false));
        }
      }
    } catch (error: any) {
      setLoading(false);
      toast({ variant: "destructive", title: "Join Failed", description: error.message });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <Sidebar />
        </aside>
        
        <main className="lg:col-span-9 space-y-8">
          <div className="bg-gradient-to-br from-indigo-600 to-primary p-10 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
             <School className="absolute -right-10 -bottom-10 h-64 w-64 text-white/10" />
             <div className="relative z-10 space-y-4">
                <h1 className="text-4xl font-headline font-bold">Private Academic Groups</h1>
                <p className="text-indigo-100 max-w-lg">
                  Create exclusive spaces for your college or classroom. Share notes, discuss internal doubts, and collaborate securely.
                </p>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-card">
              <CardHeader className="bg-primary/5 p-6 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Plus className="h-5 w-5 text-primary" />
                  Create a New Group
                </CardTitle>
                <CardDescription>Start a private space for your classmates</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleCreateGroup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="group-name">Group Name</Label>
                    <Input 
                      id="group-name" 
                      placeholder="e.g. Physics Section B 2024" 
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                      className="rounded-xl h-12"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="group-desc">Description (Optional)</Label>
                    <Textarea 
                      id="group-desc" 
                      placeholder="Discuss internal assignments and tests here." 
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      className="rounded-xl min-h-[100px] resize-none"
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full h-12 rounded-xl font-bold bg-primary hover:bg-primary/90 text-white">
                    {loading ? <Loader2 className="animate-spin h-5 w-5" /> : "Create Private Group"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-card">
              <CardHeader className="bg-accent/5 p-6 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Key className="h-5 w-5 text-accent" />
                  Join via Code
                </CardTitle>
                <CardDescription>Enter the invite code shared by your peer</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleJoinGroup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="join-code">Invite Code</Label>
                    <Input 
                      id="join-code" 
                      placeholder="ENTER CODE (e.g. AB1234)" 
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      required
                      className="rounded-xl h-12 font-mono uppercase text-center text-lg tracking-widest"
                    />
                  </div>
                  <Button type="submit" disabled={loading} variant="outline" className="w-full h-12 rounded-xl font-bold border-accent text-accent hover:bg-accent hover:text-white">
                    {loading ? <Loader2 className="animate-spin h-5 w-5" /> : "Join Group"}
                  </Button>
                  <div className="p-4 bg-secondary/20 rounded-2xl text-[10px] text-muted-foreground leading-relaxed">
                    <ShieldCheck className="h-3 w-3 inline mr-1 text-green-600" />
                    Groups are private. Only members with a valid invite code can see content and post questions within the group feed.
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-headline font-bold flex items-center gap-2 px-2 text-foreground">
              <Users className="h-6 w-6 text-primary" />
              My Private Groups
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {isLoading ? (
                <div className="col-span-full py-20 text-center"><Loader2 className="animate-spin h-10 w-10 mx-auto text-primary" /></div>
              ) : myGroups && myGroups.length > 0 ? (
                myGroups.map(group => (
                  <Link key={group.id} href={`/groups/${group.id}`}>
                    <Card className="border-none shadow-sm hover:shadow-md transition-all rounded-[2rem] h-full group bg-card">
                      <CardContent className="p-6 space-y-4">
                        <div className="h-12 w-12 bg-primary/10 rounded-2xl flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                          <Users className="h-6 w-6" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="font-bold text-lg leading-tight line-clamp-1 text-foreground">{group.name}</h3>
                          <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px]">{group.description || 'Private academic group for sharing knowledge.'}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                          <span>{group.memberIds.length} Members</span>
                          <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              ) : (
                <div className="col-span-full py-20 text-center bg-card rounded-[2.5rem] border-2 border-dashed">
                  <Users className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground font-medium">You haven't joined any private groups yet.</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
