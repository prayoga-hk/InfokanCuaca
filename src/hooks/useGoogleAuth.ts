import { useCallback, useState } from "react";

const TOKEN_KEY = "gcal_token";
const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

interface TokenResponse {
  access_token?: string;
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

export function useGoogleAuth() {
  const [token, setToken] = useState<string | null>(readToken);

  // Hanya dipanggil dari klik eksplisit "Simpan ke Google Calendar".
  const signIn = useCallback(async (): Promise<string | null> => {
    if (!CLIENT_ID) {
      throw new Error(
        "VITE_GOOGLE_CLIENT_ID belum diatur. Konfigurasi Google Cloud dan isi env tersebut terlebih dahulu.",
      );
    }
    const oauth2 = await waitForOAuth2();

    return new Promise<string | null>((resolve, reject) => {
      const client = oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPE,
        callback: (response) => {
          if (response.access_token) {
            try {
              localStorage.setItem(TOKEN_KEY, response.access_token);
            } catch {
              // token tetap dipakai di memori kalau storage tidak tersedia
            }
            setToken(response.access_token);
            resolve(response.access_token);
          } else if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(null);
          }
        },
        error_callback: (error) => {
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
      client.requestAccessToken({ prompt: "select_account" });
    });
  }, []);

  const signOut = useCallback(() => {
    if (token) {
      try {
        window.google?.accounts?.oauth2?.revoke?.(token);
      } catch {
        // pencabutan token di Google bersifat opsional
      }
    }
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // abaikan kalau storage tidak tersedia
    }
    setToken(null);
  }, [token]);

  return { token, signIn, signOut };
}
