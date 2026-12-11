import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { apiClient, loginRateLimitGate } from "../lib/api";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import type { UserProfile } from "../types";

interface LocalAccountRecord {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  salt: string;
  passwordHash: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isSupabaseReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (fullName: string, email: string, password: string) => Promise<{ needsVerification: boolean }>;
  loginWithGoogle: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<string>;
  updateProfile: (updates: { fullName?: string; avatarUrl?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const LOCAL_USERS_KEY = "depthforge_local_accounts_v1";
const LOCAL_SESSION_KEY = "depthforge_local_session_v1";

async function deriveSaltedHash(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const saltBytes = Uint8Array.from(
    saltHex.match(/.{1,2}/g)?.map((b) => parseInt(b, 16)) || [1, 2, 3, 4]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function loadLocalAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    return raw ? (JSON.parse(raw) as LocalAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts: LocalAccountRecord[]) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(accounts));
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      let mounted = true;
      supabase.auth.getSession().then(({ data }) => {
        if (!mounted) return;
        const sessionUser = data.session?.user;
        if (sessionUser) {
          setUser({
            id: sessionUser.id,
            email: sessionUser.email || "",
            fullName:
              (sessionUser.user_metadata?.full_name as string) ||
              sessionUser.email?.split("@")[0] ||
              "Creator",
            avatarUrl: sessionUser.user_metadata?.avatar_url as string | undefined,
            provider: "supabase",
          });
        }
        setLoading(false);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        const sUser = session?.user;
        if (sUser) {
          setUser({
            id: sUser.id,
            email: sUser.email || "",
            fullName:
              (sUser.user_metadata?.full_name as string) ||
              sUser.email?.split("@")[0] ||
              "Creator",
            avatarUrl: sUser.user_metadata?.avatar_url as string | undefined,
            provider: "supabase",
          });
        } else {
          setUser(null);
        }
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

    // Local preview session persistence (PBKDF2 hashed accounts, never plaintext)
    try {
      const savedId = localStorage.getItem(LOCAL_SESSION_KEY);
      if (savedId) {
        const account = loadLocalAccounts().find((a) => a.id === savedId);
        if (account) {
          setUser({
            id: account.id,
            email: account.email,
            fullName: account.fullName,
            avatarUrl: account.avatarUrl,
            provider: "local_preview",
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();

    // Enforce server-side login rate limit if backend is reachable
    try {
      await loginRateLimitGate(cleanEmail, "check");
    } catch (gateErr) {
      if (axios.isAxiosError(gateErr) && gateErr.response?.status === 429) {
        const msg =
          (gateErr.response.data as { message?: string })?.message ||
          "Too many failed login attempts. Please try again later.";
        throw new Error(msg);
      }
    }

    const recordFailure = async () => {
      try {
        await loginRateLimitGate(cleanEmail, "failure");
      } catch (failErr) {
        if (axios.isAxiosError(failErr) && failErr.response?.status === 429) {
          const msg =
            (failErr.response.data as { message?: string })?.message ||
            "Too many failed login attempts. Please try again later.";
          throw new Error(msg);
        }
      }
    };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        if (error.message.toLowerCase().includes("failed to fetch")) {
          throw new Error(
            "Unable to reach the authentication server. Please check your internet or DNS connection and try again."
          );
        }
        await recordFailure();
        throw new Error(error.message);
      }
      await loginRateLimitGate(cleanEmail, "reset").catch(() => {});
      return;
    }

    const accounts = loadLocalAccounts();
    const match = accounts.find((a) => a.email === cleanEmail);
    if (!match) {
      await recordFailure();
      throw new Error("Invalid email or password.");
    }
    const candidateHash = await deriveSaltedHash(password, match.salt);
    if (candidateHash !== match.passwordHash) {
      await recordFailure();
      throw new Error("Invalid email or password.");
    }
    await loginRateLimitGate(cleanEmail, "reset").catch(() => {});
    localStorage.setItem(LOCAL_SESSION_KEY, match.id);
    setUser({
      id: match.id,
      email: match.email,
      fullName: match.fullName,
      avatarUrl: match.avatarUrl,
      provider: "local_preview",
    });
  }, []);

  const signup = useCallback(async (fullName: string, email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (isSupabaseConfigured && supabase) {
      // Provision confirmed account via backend first so no email confirmation step blocks sign-in.
      try {
        await apiClient.post("/api/auth/register", {
          full_name: cleanName,
          email: cleanEmail,
          password,
        });
        const { error: loginErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (loginErr) throw new Error(loginErr.message);
        return { needsVerification: false };
      } catch (regErr) {
        if (axios.isAxiosError(regErr)) {
          const status = regErr.response?.status;
          const detail = (regErr.response?.data as { detail?: string; message?: string })?.detail
            || (regErr.response?.data as { message?: string })?.message;
          if (status === 409 || status === 422) {
            throw new Error(detail || "Unable to create account.");
          }
        } else if (regErr instanceof Error) {
          throw regErr;
        }
      }

      // Fallback to direct Supabase signup if backend auto-confirm endpoint is unavailable
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { full_name: cleanName } },
      });
      if (error) throw new Error(error.message);
      if (!data.session) {
        throw new Error(
          "Account created, but email confirmation is still enabled in Supabase Auth settings. Turn off 'Confirm email' in Supabase Authentication -> Providers -> Email, then sign in."
        );
      }
      return { needsVerification: false };
    }

    const accounts = loadLocalAccounts();
    if (accounts.some((a) => a.email === cleanEmail)) {
      throw new Error("An account with this email already exists.");
    }

    const salt = generateSaltHex();
    const passwordHash = await deriveSaltedHash(password, salt);
    const newAccount: LocalAccountRecord = {
      id: crypto.randomUUID(),
      email: cleanEmail,
      fullName: cleanName,
      salt,
      passwordHash,
    };
    saveLocalAccounts([...accounts, newAccount]);
    localStorage.setItem(LOCAL_SESSION_KEY, newAccount.id);
    setUser({
      id: newAccount.id,
      email: newAccount.email,
      fullName: newAccount.fullName,
      provider: "local_preview",
    });
    return { needsVerification: false };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error("Google OAuth requires Supabase credentials (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY).");
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/app` },
    });
    if (error) throw new Error(error.message);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw new Error(error.message);
      return "Password reset instructions have been sent to your email.";
    }
    return "Email password recovery requires an active cloud authentication connection.";
  }, []);

  const updateProfile = useCallback(
    async (updates: { fullName?: string; avatarUrl?: string }) => {
      if (!user) return;
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.updateUser({
          data: {
            full_name: updates.fullName ?? user.fullName,
            avatar_url: updates.avatarUrl ?? user.avatarUrl,
          },
        });
        if (error) throw new Error(error.message);
      } else {
        const accounts = loadLocalAccounts();
        const updatedAccounts = accounts.map((a) =>
          a.id === user.id
            ? {
                ...a,
                fullName: updates.fullName ?? a.fullName,
                avatarUrl: updates.avatarUrl ?? a.avatarUrl,
              }
            : a
        );
        saveLocalAccounts(updatedAccounts);
      }

      setUser((prev) =>
        prev
          ? {
              ...prev,
              fullName: updates.fullName ?? prev.fullName,
              avatarUrl: updates.avatarUrl ?? prev.avatarUrl,
            }
          : null
      );
    },
    [user]
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSupabaseReady: isSupabaseConfigured,
        login,
        signup,
        loginWithGoogle,
        requestPasswordReset,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
