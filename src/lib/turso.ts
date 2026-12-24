// Client-side helper for server-backed Turso endpoints.
// TURSO_DATABASE_URL and TURSO_AUTH_TOKEN stay strictly on the server.

let inMemoryAuthToken: string | null = null;
let cachedTursoConfigured = false;

export const getAuthToken = (): string | null => inMemoryAuthToken;

export const setAuthToken = (token: string | null) => {
  inMemoryAuthToken = token && token.trim() ? token.trim() : null;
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
