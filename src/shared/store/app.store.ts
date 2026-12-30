import { create } from "zustand";
import {
  ChannelStatus,
  TransportKind,
} from "@/shared/lib/realtime/room-channel";

export interface AppState {
  isOnline: boolean;
  isSupabaseConfigured: boolean;
  transportKind: TransportKind | null;
  channelStatus: ChannelStatus | null;
  isPageExiting: boolean;
  setIsOnline: (status: boolean) => void;
  setIsSupabaseConfigured: (status: boolean) => void;
  setTransportKind: (kind: TransportKind | null) => void;
  setChannelStatus: (status: ChannelStatus | null) => void;
  setIsPageExiting: (status: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isOnline: true,
  isSupabaseConfigured: true,
  transportKind: null,
  channelStatus: null,
  isPageExiting: false,
  setIsOnline: (status) => set({ isOnline: status }),
  setIsSupabaseConfigured: (status) => set({ isSupabaseConfigured: status }),
  setTransportKind: (kind) => set({ transportKind: kind }),
  setChannelStatus: (status) => set({ channelStatus: status }),
  setIsPageExiting: (status) => set({ isPageExiting: status }),
}));
