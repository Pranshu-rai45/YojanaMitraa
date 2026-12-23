import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { SUPPORTED_LANGUAGE_CODES } from '@/constants/languages';

export type ThemeMode = 'light' | 'dark';

interface UiState {
  theme: ThemeMode;
  language: string;
  chatbotOpen: boolean;
  chatbotInitialPrompt: string;
  recentlyViewedIds: string[];
}

const initialTheme: ThemeMode =
  typeof window !== 'undefined' && localStorage.getItem('ym_theme') === 'dark' ? 'dark' : 'light';
const rawLang = typeof window !== 'undefined' ? localStorage.getItem('ym_lang') || 'en' : 'en';
const initialLang: string = SUPPORTED_LANGUAGE_CODES.includes(rawLang) ? rawLang : 'en';

let initialRecent: string[] = [];
if (typeof window !== 'undefined') {
  try {
    initialRecent = JSON.parse(localStorage.getItem('ym_recent') || '[]');
  } catch {
    initialRecent = [];
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    theme: initialTheme,
    language: initialLang,
    chatbotOpen: false,
    chatbotInitialPrompt: '',
    recentlyViewedIds: initialRecent,
  } as UiState,
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') {
        localStorage.setItem('ym_theme', state.theme);
        document.documentElement.classList.toggle('dark', state.theme === 'dark');
      }
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
      if (typeof window !== 'undefined') {
        localStorage.setItem('ym_theme', state.theme);
        document.documentElement.classList.toggle('dark', state.theme === 'dark');
      }
    },
    setLanguage(state, action: PayloadAction<string>) {
      state.language = action.payload;
      if (typeof window !== 'undefined') {
        localStorage.setItem('ym_lang', action.payload);
      }
    },
    setChatbotOpen(state, action: PayloadAction<boolean>) {
      state.chatbotOpen = action.payload;
      if (!action.payload) state.chatbotInitialPrompt = '';
    },
    openChatbotWithPrompt(state, action: PayloadAction<string>) {
      state.chatbotOpen = true;
      state.chatbotInitialPrompt = action.payload;
    },
    recordRecentlyViewed(state, action: PayloadAction<string>) {
      const next = [action.payload, ...state.recentlyViewedIds.filter((id) => id !== action.payload)].slice(
        0,
        8,
      );
      state.recentlyViewedIds = next;
      if (typeof window !== 'undefined') {
        localStorage.setItem('ym_recent', JSON.stringify(next));
      }
    },
  },
});

export const {
  toggleTheme,
  setTheme,
  setLanguage,
  setChatbotOpen,
  openChatbotWithPrompt,
  recordRecentlyViewed,
} = uiSlice.actions;

export default uiSlice.reducer;
