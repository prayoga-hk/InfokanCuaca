import { useState } from "react";
import { loginWithGoogle, type DbUser } from "../lib/db";

const SESSION_KEY = "infokancuaca.session";
const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

export interface Session {
  token: string;
  user: DbUser;
}

function tokenExpired(token: string): boolean {
  try {
    const body = token.split(".")[0];
    const payload = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))) as {
      exp?: number;
    };
    return !payload.exp || payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.token || tokenExpired(parsed.token)) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // sesi tetap dipakai di memori kalau storage tidak tersedia
  }
}

export function useNeonAuth() {
  const [session, setSession] = useState<Session | null>(readSession);
  const [error, setError] = useState<string | null>(null);

  const signInWithGoogle = async (credential: string) => {
    setError(null);
    try {
      const next = await loginWithGoogle(credential);
      saveSession(next);
      setSession(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const signOut = () => {
    saveSession(null);
    setSession(null);
    setError(null);
  };

  return {
    session,
    user: session?.user ?? null,
    token: session?.token ?? null,
    configured: Boolean(CLIENT_ID),
    signInWithGoogle,
    signOut,
    error,
  };
}
