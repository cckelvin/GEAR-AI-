// Client-side helper for server-backed Turso endpoints.
// TURSO_DATABASE_URL and TURSO_AUTH_TOKEN stay strictly on the server.

const AUTH_TOKEN_STORAGE_KEY = 'gear_auth_token';

const readStoredAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    return stored && stored.trim() ? stored.trim() : null;
  } catch {
    return null;
  }
};

let inMemoryAuthToken: string | null = readStoredAuthToken();
let cachedTursoConfigured = false;

export const getAuthToken = (): string | null => {
  if (!inMemoryAuthToken) {
    inMemoryAuthToken = readStoredAuthToken();
  }
  return inMemoryAuthToken;
};

export const setAuthToken = (token: string | null) => {
  const normalized = token && token.trim() ? token.trim() : null;
  inMemoryAuthToken = normalized;
  if (typeof window !== 'undefined') {
    try {
      if (normalized) {
        window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, normalized);
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    } catch {}
  }
};

export const getIsTursoConfigured = (): boolean => cachedTursoConfigured;

export const setTursoConfiguredState = (configured: boolean) => {
  cachedTursoConfigured = configured;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('gear-turso-configured-change', { detail: { isConfigured: configured } })
    );
  }
};

export async function refreshPublicConfig(): Promise<{ hasTurso: boolean; activeModel?: string }> {
  try {
    const res = await fetch('/api/config/public');
    if (!res.ok) return { hasTurso: false };
    const data = await res.json();
    const hasTurso = Boolean(data?.hasTurso);
    setTursoConfiguredState(hasTurso);
    return { hasTurso, activeModel: data?.activeModel };
  } catch {
    return { hasTurso: false };
  }
}

export async function tursoFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  return fetch(path, { ...init, headers });
}

if (typeof window !== 'undefined') {
  refreshPublicConfig().catch(() => {});
}
