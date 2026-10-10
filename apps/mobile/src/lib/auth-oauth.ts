import * as WebBrowser from "expo-web-browser";
import { makeRedirectUri } from "expo-auth-session";
import Constants from "expo-constants";
import { Linking } from "react-native";
import { supabase } from "@/lib/supabase";

/**
 * Returns the correct OAuth redirect URI:
 * - Expo Go  → exp://IP:PORT/--/choose-role
 * - Standalone build → bajaaj://choose-role
 */
export function getAuthRedirectUri(): string {
  const isExpoGo = Constants.appOwnership === "expo";

  const uri = makeRedirectUri(
    isExpoGo
      ? { path: "choose-role" }
      : { scheme: "bajaaj", path: "choose-role" }
  );

  console.log(`[OAuth] redirectUri (${isExpoGo ? "Expo Go" : "Standalone"}):`, uri);
  return uri;
}

/**
 * Parse token params from OAuth callback URL.
 * Handles both hash (#access_token=...) and query (?code=...) formats.
 */
export function parseOAuthCallbackUrl(url: string): Record<string, string> {
  const hashIndex = url.indexOf("#");
  const queryIndex = url.indexOf("?");
  let paramsString = "";

  if (hashIndex !== -1) {
    paramsString = url.substring(hashIndex + 1);
  } else if (queryIndex !== -1) {
    paramsString = url.substring(queryIndex + 1);
  }

  const params: Record<string, string> = {};
  paramsString.split("&").forEach((part) => {
    const eqIdx = part.indexOf("=");
    if (eqIdx !== -1) {
      const key = part.substring(0, eqIdx);
      const val = part.substring(eqIdx + 1);
      try {
        params[decodeURIComponent(key)] = decodeURIComponent(val.replace(/\+/g, " "));
      } catch {
        // ignore malformed
      }
    }
  });
  return params;
}

/**
 * Handle an incoming OAuth deep-link URL (called from Linking listener in _layout.tsx).
 * Returns true if it was an OAuth callback we handled.
 */
export async function handleOAuthDeepLink(url: string): Promise<boolean> {
  if (!url.includes("choose-role") && !url.includes("access_token") && !url.includes("code=")) {
    return false;
  }

  console.log("[OAuth] Handling deep link:", url);
  const params = parseOAuthCallbackUrl(url);

  if (params.access_token && params.refresh_token) {
    const { error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) console.error("[OAuth] setSession error:", error.message);
    return true;
  }

  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) console.error("[OAuth] exchangeCodeForSession error:", error.message);
    return true;
  }

  return false;
}

/**
 * Opens the OAuth provider login page.
 *
 * Strategy:
 * - Expo Go: uses Linking.openURL → opens real Safari which CAN redirect to exp://
 *   because iOS registers Expo Go as the handler for exp://.
 * - Standalone build: uses WebBrowser.openAuthSessionAsync which handles bajaaj:// natively.
 */
export async function signInWithOAuthProvider(
  provider: "google" | "facebook" | "apple"
): Promise<void> {
  const isExpoGo = Constants.appOwnership === "expo";
  const redirectUrl = getAuthRedirectUri();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: redirectUrl,
      skipBrowserRedirect: true,
    },
  });

  if (error) {
    console.error("[OAuth] signInWithOAuth error:", error.message);
    throw error;
  }

  if (!data?.url) {
    throw new Error("OAuth provider did not return a URL.");
  }

  console.log("[OAuth] Opening browser for provider:", provider);

  if (isExpoGo) {
    // In Expo Go: open real Safari. When Supabase redirects to exp://...
    // iOS intercepts and opens Expo Go. Linking listener handles the rest.
    await Linking.openURL(data.url);
  } else {
    // In standalone: use in-app browser with proper scheme interception
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
    if (result.type === "success" && result.url) {
      await handleOAuthDeepLink(result.url);
    }
  }
}
