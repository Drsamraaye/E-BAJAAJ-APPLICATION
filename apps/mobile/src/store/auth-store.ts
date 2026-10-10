import { create } from "zustand";
import type { Profile } from "@/types/profile";

interface AuthState {
  profile: Profile | null;
  isLoading: boolean;
  setProfile: (profile: Profile | null) => void;
  setLoading: (loading: boolean) => void;
}

/** Holds the signed-in user's profile (role, status) once loaded from
 *  `profiles` after Supabase Auth confirms the session. Routing in
 *  app/_layout.tsx reads `profile.role` to send the user to the right stack. */
export const useAuthStore = create<AuthState>((set) => ({
  profile: null,
  isLoading: true,
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
}));
