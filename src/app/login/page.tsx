'use client';

import { useState, useEffect } from 'react';
import { useAuth, useUser } from '@/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { BrainCircuit, Chrome, Loader2, GraduationCap, User as UserIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError, type SecurityRuleContext } from "@/firebase/errors";

export default function LoginPage() {
  const auth = useAuth();
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && !isUserLoading) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  const syncUserToFirestore = async (user: any, displayName?: string, chosenRole?: string) => {
    const userRef = doc(db, 'users', user.uid);
    try {
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        const userData = {
          id: user.uid,
          name: displayName || user.displayName || 'Anonymous User',
          email: user.email,
          role: chosenRole || 'student',
          photoURL: user.photoURL || `https://picsum.photos/seed/${user.uid}/100/100`,
          points: 0,
          badgeIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        
        setDoc(userRef, userData)
          .catch(async (err) => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: `users/${user.uid}`,
              operation: 'create',
              requestResourceData: userData
            } satisfies SecurityRuleContext));
          });
      }
    } catch (e) {
      console.warn("User sync check failed", e);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        await syncUserToFirestore(userCredential.user, name, role);
      }
      router.push('/');
    } catch (error: any) {
      setLoading(false);
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: error.message,
      });
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await syncUserToFirestore(result.user, result.user.displayName || '', 'student');
      router.push('/');
    } catch (error: any) {
      setLoading(false);
      toast({
        variant: 'destructive',
        title: 'Google Sign-In Error',
        description: error.message,
      });
    }
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="bg-primary p-3 rounded-2xl shadow-lg shadow-primary/20">
              <BrainCircuit className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-headline font-bold text-primary">SmartDoubt AI</h1>
          <p className="text-muted-foreground">Expert solutions for every academic challenge</p>
        </div>

        <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-card">
          <CardHeader className="space-y-1 p-8 pb-4">
            <CardTitle className="text-2xl font-headline font-bold">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </CardTitle>
            <CardDescription>
              {isLogin ? 'Enter your credentials to access your dashboard' : 'Join our professional academic community'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8 pt-4 space-y-4">
            <form onSubmit={handleEmailAuth} className="space-y-4">
              {!isLogin && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input 
                      id="name" 
                      placeholder="Alex Johnson" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required 
                      className="rounded-xl h-12"
                    />
                  </div>
                  <div className="space-y-3 p-4 bg-secondary/20 rounded-2xl border border-border">
                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Joining as</Label>
                    <RadioGroup 
                      defaultValue="student" 
                      onValueChange={(val) => setRole(val as 'student' | 'teacher')}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="student" id="student" />
                        <Label htmlFor="student" className="flex items-center gap-1.5 cursor-pointer">
                          <UserIcon className="h-3.5 w-3.5" /> Student
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="teacher" id="teacher" />
                        <Label htmlFor="teacher" className="flex items-center gap-1.5 cursor-pointer">
                          <GraduationCap className="h-3.5 w-3.5 text-primary" /> Teacher
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="m@school.edu" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required 
                  className="rounded-xl h-12"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input 
                  id="password" 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required 
                  className="rounded-xl h-12"
                />
              </div>
              <Button type="submit" className="w-full h-12 rounded-xl font-bold text-lg" disabled={loading}>
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (isLogin ? 'Sign In' : 'Get Started')}
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            <Button variant="outline" className="w-full h-12 rounded-xl font-bold flex gap-3" onClick={handleGoogleSignIn} disabled={loading}>
              <Chrome className="h-5 w-5" />
              Google
            </Button>
          </CardContent>
          <CardFooter className="p-8 pt-0 flex flex-col space-y-4">
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-primary font-bold hover:underline"
            >
              {isLogin ? "New to SmartDoubt? Create account" : "Already have an account? Sign In"}
            </button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
