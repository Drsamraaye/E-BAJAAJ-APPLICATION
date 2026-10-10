import "../global.css";
import { useEffect } from "react";
import { Linking } from "react-native";
import { Slot, usePathname, router } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSession } from "@/features/auth/useSession";
import { useAuthStore } from "@/store/auth-store";
import { LoadingState } from "@/components/LoadingState";
import { handleOAuthDeepLink } from "@/lib/auth-oauth";
import { supabase } from "@/lib/supabase";

function MainLayout() {
  useSession();
  const { profile, isLoading } = useAuthStore();
  const pathname = usePathname();

  const inAuthGroup =
    pathname.startsWith("/(auth)") ||
    pathname === "/login" ||
    pathname === "/otp" ||
    pathname.startsWith("/register");

  // Handle OAuth deep-link callbacks (Google, Facebook, Apple)
  useEffect(() => {
    async function handleIncomingUrl(url: string) {
      console.log("[DeepLink] Received:", url);
      const handled = await handleOAuthDeepLink(url);
      if (handled) {
        // After setting the session, check profile and route accordingly
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("id, role")
            .eq("id", user.id)
            .maybeSingle();

          if (!profile) {
            router.replace("/(auth)/choose-role");
          } else if (profile.role === "PASSENGER") {
            router.replace("/(passenger)/home");
          } else if (profile.role === "DRIVER") {
            router.replace("/(driver)/home");
          } else if (profile.role === "ADMIN") {
            router.replace("/(admin)/dashboard");
          }
        }
      }
    }

    // Handle URL that opened the app (cold start)
    Linking.getInitialURL().then((url) => {
      if (url) handleIncomingUrl(url);
    });

    // Handle URL when app is already running (warm start)
    const subscription = Linking.addEventListener("url", ({ url }) => {
      handleIncomingUrl(url);
    });

    return () => subscription.remove();
  }, []);

  // Route protection: redirect unauthenticated users to login
  useEffect(() => {
    if (isLoading) return;

    if (!profile && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (profile?.role === "PASSENGER" && pathname === "/") {
      router.replace("/(passenger)/home");
    } else if (profile?.role === "DRIVER" && pathname === "/") {
      router.replace("/(driver)/home");
    } else if (profile?.role === "ADMIN" && pathname === "/") {
      router.replace("/(admin)/dashboard");
    }
  }, [profile, isLoading, inAuthGroup, pathname]);

  if (isLoading && !inAuthGroup) {
    return <LoadingState label="Starting Bajaaj..." />;
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MainLayout />
    </SafeAreaProvider>
  );
}
