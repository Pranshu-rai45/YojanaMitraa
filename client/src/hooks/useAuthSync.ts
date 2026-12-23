import { multiFactor, onAuthStateChanged } from 'firebase/auth';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import type { UserRole } from '@shared/types';
import { firebaseAuth } from '@/config/firebase';
import {
  fetchUserApplications,
  fetchUserBookmarks,
  fetchUserNotifications,
  fetchUserProfile,
} from '@/services/userService';
import type { AppDispatch } from '@/store';
import { clearAuth, setAuthUser, setUserProfile } from '@/store/authSlice';
import {
  loadOpportunities,
  setApplications,
  setBookmarks,
  setNotifications,
} from '@/store/opportunitiesSlice';

export function useAppBootstrap() {
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    const savedTheme = localStorage.getItem('ym_theme') || 'light';
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    dispatch(loadOpportunities());
  }, [dispatch]);

  useEffect(() => {
    if (!firebaseAuth) {
      dispatch(clearAuth());
      return;
    }

    const unsub = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (!fbUser) {
        dispatch(clearAuth());
        dispatch(setBookmarks([]));
        dispatch(setApplications([]));
        dispatch(setNotifications([]));
        return;
      }

      const tokenResult = await fbUser.getIdTokenResult();
      const roleClaim = tokenResult.claims.role;
      const role: UserRole =
        roleClaim === 'super_admin' || roleClaim === 'admin' ? roleClaim : 'user';

      dispatch(
        setAuthUser({
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || undefined,
          emailVerified: fbUser.emailVerified,
          role,
          mfaEnrolled: (multiFactor(fbUser).enrolledFactors?.length ?? 0) > 0,
        }),
      );

      try {
        const [profile, bookmarks, applications, notifications] = await Promise.all([
          fetchUserProfile(fbUser.uid),
          fetchUserBookmarks(fbUser.uid),
          fetchUserApplications(fbUser.uid),
          fetchUserNotifications(fbUser.uid),
        ]);
        dispatch(setUserProfile(profile));
        dispatch(setBookmarks(bookmarks));
        dispatch(setApplications(applications));
        dispatch(setNotifications(notifications));
      } catch {
        // Non-fatal if Firestore rules/emulator aren't initialized yet
      }
    });

    return () => unsub();
  }, [dispatch]);
}
