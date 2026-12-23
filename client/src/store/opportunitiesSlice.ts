import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ApplicationRecord, BookmarkRecord, NotificationItem, Opportunity } from '@shared/types';
import { fetchCatalogOpportunities } from '@/services/catalogService';

interface OpportunitiesState {
  items: Opportunity[];
  dataSource: 'api' | 'firestore' | 'demo_fixtures';
  loading: boolean;
  error: string | null;
  bookmarks: BookmarkRecord[];
  applications: ApplicationRecord[];
  notifications: NotificationItem[];
}

const initialState: OpportunitiesState = {
  items: [],
  dataSource: 'firestore',
  loading: false,
  error: null,
  bookmarks: [],
  applications: [],
  notifications: [],
};

export const loadOpportunities = createAsyncThunk('opportunities/loadAll', async () => {
  return fetchCatalogOpportunities();
});

const opportunitiesSlice = createSlice({
  name: 'opportunities',
  initialState,
  reducers: {
    setOpportunities(
      state,
      action: PayloadAction<{ items: Opportunity[]; dataSource: OpportunitiesState['dataSource'] }>,
    ) {
      state.items = action.payload.items;
      state.dataSource = action.payload.dataSource;
    },
    setBookmarks(state, action: PayloadAction<BookmarkRecord[]>) {
      state.bookmarks = action.payload;
    },
    setApplications(state, action: PayloadAction<ApplicationRecord[]>) {
      state.applications = action.payload;
    },
    setNotifications(state, action: PayloadAction<NotificationItem[]>) {
      state.notifications = action.payload;
    },
    markNotificationReadLocally(state, action: PayloadAction<string>) {
      const target = state.notifications.find((n) => n.id === action.payload);
      if (target) target.read = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadOpportunities.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadOpportunities.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.dataSource = action.payload.dataSource;
      })
      .addCase(loadOpportunities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Unable to load opportunities';
      });
  },
});

export const {
  setOpportunities,
  setBookmarks,
  setApplications,
  setNotifications,
  markNotificationReadLocally,
} = opportunitiesSlice.actions;

export default opportunitiesSlice.reducer;
