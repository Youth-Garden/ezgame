import { create } from "zustand";

export interface AppState {
  isOnline: boolean;
  isSupabaseConfigured: boolean;
  isPageExiting: boolean;
  setIsOnline: (status: boolean) => void;
  setIsSupabaseConfigured: (status: boolean) => void;
  setIsPageExiting: (status: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isOnline: true,
  isSupabaseConfigured: true,
  isPageExiting: false,
  setIsOnline: (status) => set({ isOnline: status }),
  setIsSupabaseConfigured: (status) => set({ isSupabaseConfigured: status }),
  setIsPageExiting: (status) => set({ isPageExiting: status }),
}));
