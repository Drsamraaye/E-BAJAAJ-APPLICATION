import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth-store";

/**
 * Keeps the auth store in sync with Supabase Auth.
 * Loads the user's profile row on initial session and on auth state changes.
 * Avoids redundant setLoading(true) toggles to prevent infinite re-render loops.
 */
export function useSession() {
  const setProfile = useAuthStore((s) => s.setProfile);
  const setLoading = useAuthStore((s) => s.setLoading);

  useEffect(() => {
    let active = true;

    async function loadProfile(userId: string | undefined) {
      if (!userId) {
        if (active) {
          setProfile(null);
          setLoading(false);
        }
        return;
      }
      try {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle();

        if (active) {
          setProfile(data ?? null);
        }
      } catch (e) {
        console.error("Error loading profile:", e);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    // 1. Initial session load
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active) {
        loadProfile(session?.user.id);
      }
    });

    // 2. Auth state change listener (do not toggle global loading state back and forth)
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        loadProfile(session?.user.id);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [setProfile, setLoading]);
}
