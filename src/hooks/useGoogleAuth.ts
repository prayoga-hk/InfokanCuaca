import { useCallback, useState } from "react";

const TOKEN_KEY = "gcal_token";
const EXPIRY_KEY = "gcal_token_expires_at";
const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

interface TokenClient {
  requestAccessToken: (overrides?: { prompt?: string }) => void;
}

interface TokenClientConfig {
  client_id: string;
  scope: string;
  callback: (response: TokenResponse) => void;
  error_callback?: (error: { type?: string; message?: string }) => void;
}

interface GoogleOAuth2 {
  initTokenClient: (config: TokenClientConfig) => TokenClient;
  revoke?: (token: string, done?: () => void) => void;
}

interface TokenError {
  type?: string;
  message?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOAuth2;
      };
    };
  }
}

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function readExpiry(): number {
  try {
    return Number(localStorage.getItem(EXPIRY_KEY)) || 0;
  } catch {
    return 0;
  }
}

function tokenIsFresh(expiry: number): boolean {
  // Token lama tanpa expires_in (sebelum update) dianggap fresh sampai 401.
  return expiry === 0 || expiry > Date.now() + 30_000;
}

function saveToken(token: string, expiresIn?: number) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    if (expiresIn && Number.isFinite(expiresIn)) {
      localStorage.setItem(
        EXPIRY_KEY,
        String(Date.now() + expiresIn * 1000),
      );
    } else {
      localStorage.removeItem(EXPIRY_KEY);
    }
  } catch {
    // token tetap dipakai di memori kalau storage tidak tersedia
  }
}

function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRY_KEY);
  } catch {
    // abaikan kalau storage tidak tersedia
  }
}

async function waitForOAuth2(): Promise<GoogleOAuth2> {
  const started = Date.now();
  for (;;) {
    const oauth2 = window.google?.accounts?.oauth2;
    if (oauth2) return oauth2;
    if (Date.now() - started > 8000) {
      throw new Error(
        "Layanan login Google belum siap. Periksa koneksi internet lalu coba lagi.",
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

function isCancelError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.message === "popup_closed" || err.message === "access_denied")
  );
}

function requestNewToken(
  oauth2: GoogleOAuth2,
  prompt: "" | "select_account",
): Promise<string | null> {
  return new Promise<string | null>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (response) => {
        if (response.access_token) {
          saveToken(response.access_token, response.expires_in);
          resolve(response.access_token);
        } else if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(null);
        }
      },
      error_callback: (error: TokenError) => {
        if (error.type === "popup_closed" || error.type === "access_denied") {
          resolve(null);
        } else if (
          error.type === "popup_failed_to_open" ||
          /popup/i.test(error.message ?? "")
        ) {
          reject(
            new Error(
              "Popup Google diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.",
            ),
          );
        } else {
          reject(
            new Error(
              error.message ||
                `Login Google gagal (${error.type ?? "tidak diketahui"})`,
            ),
          );
        }
      },
    });
    client.requestAccessToken(prompt ? { prompt } : undefined);
  });
}

export function useGoogleAuth() {
  const [token, setToken] = useState<string | null>(readToken);

  const getAccessToken = useCallback(
    async (forceRefresh = false): Promise<string | null> => {
      const existing = readToken();
      if (!forceRefresh && existing && tokenIsFresh(readExpiry())) {
        setToken(existing);
        return existing;
      }

      if (!CLIENT_ID) {
        throw new Error(
          "VITE_GOOGLE_CLIENT_ID belum diatur. Konfigurasi Google Cloud dan isi env tersebut terlebih dahulu.",
        );
      }
      const oauth2 = await waitForOAuth2();

      // Sudah pernah login: minta token baru tanpa memilih akun / login ulang.
      if (existing || forceRefresh) {
        try {
          const refreshed = await requestNewToken(oauth2, "");
          if (refreshed) {
            setToken(refreshed);
            return refreshed;
          }
          // Jika popup ditutup / akses ditolak, jangan paksa login ulang.
          return null;
        } catch (err) {
          if (isCancelError(err)) return null;
          // Sesi Google benar-benar habis: baru minta login interaktif.
        }
      }

      const fresh = await requestNewToken(oauth2, "select_account");
      if (fresh) setToken(fresh);
      return fresh;
    },
    [],
  );

  const signIn = useCallback(
    () => getAccessToken(false),
    [getAccessToken],
  );

  const signOut = useCallback(() => {
    const activeToken = readToken() ?? token;
    if (activeToken) {
      try {
        window.google?.accounts?.oauth2?.revoke?.(activeToken);
      } catch {
        // pencabutan token di Google bersifat opsional
      }
    }
    clearStoredToken();
    setToken(null);
  }, [token]);

  return { token, signedIn: Boolean(token), getAccessToken, signIn, signOut };
}
