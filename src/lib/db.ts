export interface DbUser {
  sub: string;
  email: string | null;
  name: string | null;
}

export class DbApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function callDb<T>(
  body: Record<string, unknown>,
  token?: string,
): Promise<T> {
  const res = await fetch("/api/db", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // respons bukan JSON
  }
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `HTTP ${res.status}`;
    if (res.status === 401 && token) {
      window.dispatchEvent(new Event("infokancuaca:auth-expired"));
    }
    throw new DbApiError(res.status, message);
  }
  return data as T;
}

export function loginWithGoogle(credential: string) {
  return callDb<{ token: string; user: DbUser }>({
    action: "login",
    credential,
  });
}

export function dbRequest<T>(
  body: Record<string, unknown>,
  token: string,
): Promise<T> {
  return callDb<T>(body, token);
}
