import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import opportunitiesReducer from './opportunitiesSlice';
import uiReducer from './uiSlice';

export const store = configureStore({
  reducer: {
    ui: uiReducer,
    auth: authReducer,
    opportunities: opportunitiesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
