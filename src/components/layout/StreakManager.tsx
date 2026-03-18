
"use client";

import { useEffect } from "react";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { format, subDays, isSameDay, parseISO, differenceInDays } from "date-fns";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError, type SecurityRuleContext } from "@/firebase/errors";

/**
 * StreakManager is a background component that handles the Daily Login Streak logic.
 * It checks if the user's login streak needs to be incremented or reset.
 */
export function StreakManager() {
  const { user } = useUser();
  const db = useFirestore();
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profile } = useDoc(userDocRef);

  useEffect(() => {
    if (!profile || !user) return;

    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    const lastLoginStr = profile.lastLoginDate;

    // If they already logged in today, do nothing
    if (lastLoginStr === todayStr) return;

    let newStreak = 1;
    let bonusPoints = 0;

    if (lastLoginStr) {
      const lastLogin = parseISO(lastLoginStr);
      const diff = differenceInDays(today, lastLogin);

      if (diff === 1) {
        // Logged in yesterday! Increment streak
        newStreak = (profile.loginStreak || 0) + 1;
        
        // Bonus points every 7 days
        if (newStreak % 7 === 0) {
          bonusPoints = 20;
        }
      } else if (diff > 1) {
        // Missed a day or more. Reset streak
        newStreak = 1;
      }
    }

    const updates: any = {
      loginStreak: newStreak,
      lastLoginDate: todayStr,
      updatedAt: serverTimestamp()
    };

    if (bonusPoints > 0) {
      updates.points = increment(bonusPoints);
    }

    if (newStreak > (profile.longestStreak || 0)) {
      updates.longestStreak = newStreak;
    }

    updateDoc(doc(db, 'users', user.uid), updates)
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `users/${user.uid}`,
          operation: 'update',
          requestResourceData: updates
        } satisfies SecurityRuleContext));
      });
  }, [profile, user, db]);

  return null;
}
