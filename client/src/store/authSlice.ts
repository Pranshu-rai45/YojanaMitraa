import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { UserProfile, UserRole } from '@shared/types';

export interface AuthUserSummary {
  uid: string;
  email: string;
  displayName?: string;
  emailVerified: boolean;
  role: UserRole;
  mfaEnrolled?: boolean;
}

interface AuthState {
  initialized: boolean;
  loading: boolean;
  user: AuthUserSummary | null;
  profile: UserProfile | null;
}

const initialState: AuthState = {
  initialized: false,
  loading: true,
  user: null,
  profile: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    setAuthUser(state, action: PayloadAction<AuthUserSummary | null>) {
      state.user = action.payload;
      state.initialized = true;
      state.loading = false;
    },
    setUserProfile(state, action: PayloadAction<UserProfile | null>) {
      state.profile = action.payload;
    },
    clearAuth(state) {
      state.user = null;
      state.profile = null;
      state.initialized = true;
      state.loading = false;
    },
  },
});

export const { setAuthLoading, setAuthUser, setUserProfile, clearAuth } = authSlice.actions;
export default authSlice.reducer;
