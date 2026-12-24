import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const getEffectiveSupabaseUrl = (): string => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = window.localStorage.getItem('gear_supabase_url');
    if (stored && stored.trim() && !stored.includes('placeholder')) {
      return stored.trim();
    }
    // Also check current space env if available
    const spaceId = window.localStorage.getItem('gear_current_space_id');
    if (spaceId) {
      try {
        const spaceEnv = window.localStorage.getItem(`gear_env_${spaceId}`);
        if (spaceEnv) {
          const parsed = JSON.parse(spaceEnv);
          const found = parsed.find((v: any) => v && ['SUPABASE_URL', 'VITE_SUPABASE_URL'].includes(v.name?.toUpperCase()));
          if (found?.value?.trim()) return found.value.trim();
        }
      } catch (e) {}
    }
  }

  const metaEnv = (import.meta.env.VITE_SUPABASE_URL as string) || (import.meta.env.SUPABASE_URL as string) || '';
  if (metaEnv && !metaEnv.includes('placeholder')) return metaEnv.trim();

  if (typeof process !== 'undefined' && process.env) {
    const procEnv = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
    if (procEnv && !procEnv.includes('placeholder')) return procEnv.trim();
  }

  return '';
};

export const getEffectiveSupabaseKey = (): string => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = window.localStorage.getItem('gear_supabase_key');
    if (stored && stored.trim() && !stored.includes('placeholder')) {
      return stored.trim();
    }
    // Also check current space env if available
    const spaceId = window.localStorage.getItem('gear_current_space_id');
    if (spaceId) {
      try {
        const spaceEnv = window.localStorage.getItem(`gear_env_${spaceId}`);
        if (spaceEnv) {
          const parsed = JSON.parse(spaceEnv);
          const found = parsed.find((v: any) => v && ['SUPABASE_KEY', 'SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY', 'VITE_SUPABASE_KEY'].includes(v.name?.toUpperCase()));
          if (found?.value?.trim()) return found.value.trim();
        }
      } catch (e) {}
    }
  }

  const metaEnv = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || (import.meta.env.SUPABASE_ANON_KEY as string) || (import.meta.env.SUPABASE_KEY as string) || (import.meta.env.VITE_SUPABASE_KEY as string) || '';
  if (metaEnv && !metaEnv.includes('placeholder')) return metaEnv.trim();

  if (typeof process !== 'undefined' && process.env) {
    const procEnv = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || process.env.VITE_SUPABASE_KEY || '';
    if (procEnv && !procEnv.includes('placeholder')) return procEnv.trim();
  }

  return '';
};

export const checkIsConfigured = (url: string, key: string): boolean => {
  return Boolean(
    url &&
    url.trim().length > 10 &&
    !url.includes('placeholder-project') &&
    (url.startsWith('https://') || url.startsWith('http://')) &&
    key &&
    key.trim().length > 10 &&
    !key.includes('placeholder-key')
  );
};

export const getIsSupabaseConfigured = (): boolean => {
  return checkIsConfigured(getEffectiveSupabaseUrl(), getEffectiveSupabaseKey());
};

export let isSupabaseConfigured = getIsSupabaseConfigured();

// Safe storage wrapper: protects against corrupt, empty, or expired session tokens in storage
const safeAuthStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window === 'undefined') return null;
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.access_token || !parsed.refresh_token) {
        window.localStorage.removeItem(key);
        return null;
      }
      return raw;
    } catch {
      if (typeof window !== 'undefined') {
        try { window.localStorage.removeItem(key); } catch {}
      }
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, value);
      }
    } catch {}
  },
  removeItem: (key: string): void => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
    } catch {}
  }
};

// Global unhandled rejection suppressor for benign AuthSessionMissingError
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason?.message || (typeof event.reason === 'string' ? event.reason : '');
    const name = event.reason?.name || '';
    if (
      msg.includes('Auth session missing') ||
      name === 'AuthSessionMissingError'
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  });
}

// Safe fetch interceptor: ensures network errors or unconfigured calls never throw uncaught TypeError
const createSafeFetch = (configured: boolean) => async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  if (!configured) {
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : ((input as any)?.url || '');
  const isAuthRequest = typeof urlStr === 'string' && urlStr.includes('/auth/v1/');

  try {
    return await fetch(input, init);
  } catch (err: any) {
    console.warn('Supabase network connection warning:', err?.message || err);
    if (isAuthRequest) {
      return new Response(JSON.stringify({ error: 'network_error', message: err?.message || 'Network fetch failed' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ error: { message: err?.message || 'Network fetch failed' } }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

const createClientInstance = (url: string, key: string): SupabaseClient => {
  const configured = checkIsConfigured(url, key);
  const targetUrl = configured ? url : 'https://local-space.gear.internal';
  const targetKey = configured ? key : 'local-anon-key';

  return createClient(targetUrl, targetKey, {
    auth: {
      persistSession: configured,
      autoRefreshToken: configured,
      detectSessionInUrl: false,
      storage: safeAuthStorage,
    },
    global: {
      fetch: createSafeFetch(configured)
    }
  });
};

let currentClient: SupabaseClient = createClientInstance(getEffectiveSupabaseUrl(), getEffectiveSupabaseKey());

export const updateSupabaseCredentials = (newUrl?: string, newKey?: string) => {
  if (typeof window !== 'undefined') {
    if (newUrl !== undefined) {
      if (newUrl.trim()) window.localStorage.setItem('gear_supabase_url', newUrl.trim());
      else window.localStorage.removeItem('gear_supabase_url');
    }
    if (newKey !== undefined) {
      if (newKey.trim()) window.localStorage.setItem('gear_supabase_key', newKey.trim());
      else window.localStorage.removeItem('gear_supabase_key');
    }
  }

  const url = getEffectiveSupabaseUrl();
  const key = getEffectiveSupabaseKey();
  isSupabaseConfigured = checkIsConfigured(url, key);
  currentClient = createClientInstance(url, key);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gear-supabase-configured-change', { detail: { isConfigured: isSupabaseConfigured } }));
  }
  return isSupabaseConfigured;
};

// Automatic client-server config synchronizer
if (typeof window !== 'undefined') {
  fetch('/api/config/public')
    .then(res => res.json())
    .then(data => {
      if (data?.hasSupabase && data.supabaseUrl && data.supabaseAnonKey) {
        const localUrl = localStorage.getItem('gear_supabase_url');
        const localKey = localStorage.getItem('gear_supabase_key');
        if (!localUrl || !localKey) {
          updateSupabaseCredentials(data.supabaseUrl, data.supabaseAnonKey);
        }
      }
    })
    .catch(() => {});
}

// Dynamic transparent proxy to always delegate to active currentClient
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const val = (currentClient as any)[prop];
    if (typeof val === 'function') {
      return val.bind(currentClient);
    }
    return val;
  }
});

export type User = {
  id: string;
  email: string;
  created_at: string;
  plan: 'free' | 'pro';
  daily_generations: number;
  last_reset: string;
};

export type Space = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_private: boolean;
  deployment_url: string | null;
  vercel_project_name: string | null;
  custom_domain: string | null;
  status: 'draft' | 'deployed';
  created_at: string;
  updated_at: string;
};

export type SpaceFile = {
  id: string;
  space_id: string;
  file_name: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type SpaceMessage = {
  id: string;
  space_id: string;
  role: 'user' | 'ai';
  text: string;
  type: string;
  status: string;
  created_at: string;
};

export type Deployment = {
  id: string;
  space_id: string;
  url: string;
  inspect_url: string | null;
  status: string;
  created_at: string;
};

export type UsageLog = {
  id: string;
  user_id: string;
  space_id: string | null;
  model: string;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  created_at: string;
};
