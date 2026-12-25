
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { createClient } from '@libsql/client';
import { GoogleGenAI } from '@google/genai';

dotenv.config();
if (fs.existsSync('.env.local')) {
  try { dotenv.config({ path: '.env.local', override: true }); } catch (e) {}
}
if (fs.existsSync('.env.production')) {
  try { dotenv.config({ path: '.env.production', override: false }); } catch (e) {}
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, 'dist');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Helper for dynamic environment variable resolution across multiple environments & aliases
const getDynamicEnv = (names) => {
  for (const n of names) {
    if (process.env[n] && process.env[n].trim()) return process.env[n].trim();
  }
  return '';
};

const isVercel = Boolean(process.env.VERCEL);

// Dynamic secret resolvers (kept strictly on the server)
const getGeminiApiKey = () => getDynamicEnv(['GEMINI_API_KEY', 'VITE_GEMINI_API_KEY', 'API_KEY', 'VITE_GEAR_API']);
const getTursoUrl = () => getDynamicEnv(['TURSO_DATABASE_URL', 'LIBSQL_URL']);
const getTursoAuthToken = () => getDynamicEnv(['TURSO_AUTH_TOKEN', 'LIBSQL_AUTH_TOKEN']);
const isTursoConfiguredServer = () => Boolean(getTursoUrl() && getTursoAuthToken());

let cachedTursoClient = null;
let cachedTursoKey = '';
const getTursoClient = () => {
  const url = getTursoUrl();
  const authToken = getTursoAuthToken();
  if (!url || !authToken) return null;
  const sig = `${url}|${authToken}`;
  if (cachedTursoClient && cachedTursoKey === sig) return cachedTursoClient;
  cachedTursoClient = createClient({ url, authToken });
  cachedTursoKey = sig;
  return cachedTursoClient;
};

const isAllowedTursoUrl = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    if (!['libsql:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

// Password & session helpers (Node built-in crypto)
const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
};

const verifyPassword = (password, storedHash) => {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
};

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000; // 90 days
const SESSION_RENEW_THRESHOLD_MS = 60 * 24 * 60 * 60 * 1000; // Renew when < 60 days remain

const createUserSession = async (db, userId, req) => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const sessionId = `ses_${crypto.randomBytes(12).toString('hex')}`;
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await db.execute({
    sql: `INSERT INTO user_sessions (session_id, user_id, token_hash, user_agent, ip_address, expires_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [sessionId, userId, tokenHash, (req.headers['user-agent'] || '').slice(0, 255), req.ip || '', expiresAt]
  });
  return { token: rawToken, expiresAt };
};

const getAuthUser = async (req) => {
  const db = getTursoClient();
  if (!db) return null;
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const tokenHash = hashToken(match[1].trim());
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const result = await db.execute({
    sql: `SELECT s.session_id, u.user_id, u.username, u.email, u.role, u.plan, s.expires_at
          FROM user_sessions s
          JOIN user_info u ON u.user_id = s.user_id
          WHERE s.token_hash = ? AND s.expires_at > ?
          LIMIT 1`,
    args: [tokenHash, nowIso]
  });
  if (!result.rows.length) return null;
  const row = result.rows[0];

  // Sliding session renewal so active users stay signed in
  const expiresMs = Date.parse(String(row.expires_at || ''));
  if (!Number.isFinite(expiresMs) || expiresMs - nowMs < SESSION_RENEW_THRESHOLD_MS) {
    const newExpiresAt = new Date(nowMs + SESSION_TTL_MS).toISOString();
    db.execute({
      sql: 'UPDATE user_sessions SET expires_at = ? WHERE session_id = ?',
      args: [newExpiresAt, String(row.session_id)]
    }).catch(() => {});
  }

  return {
    id: String(row.user_id),
    username: String(row.username),
    email: String(row.email),
    role: String(row.role),
    plan: String(row.plan)
  };
};

const requireTursoAuth = async (req, res, next) => {
  try {
    const db = getTursoClient();
    if (!db) {
      return res.status(503).json({ error: 'Turso database is not configured on the server.' });
    }
    const user = await getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    req.tursoDb = db;
    req.authUser = user;
    return next();
  } catch (err) {
    console.error('Auth verification error:', err);
    return res.status(500).json({ error: 'Authentication check failed.' });
  }
};

const VERCEL_TOKEN = process.env.VERCEL_TOKEN || '';
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID || '';
const RENDER_API_KEY = process.env.RENDER_API_KEY || '';
const SPACESHIP_API_KEY = process.env.SPACESHIP_API_KEY || '';
const SPACESHIP_API_SECRET = process.env.SPACESHIP_API_SECRET || '';
const SPACESHIP_API_URL = (process.env.SPACESHIP_API_URL || "https://api.spaceship.com/v1").replace(/\/$/, "");

// Normalize OpenRouter keys (strips quotes, accidental ENV_VAR=, and duplicate "Bearer " prefixes)
const normalizeOpenRouterKey = (raw) => {
  if (typeof raw !== 'string') return '';
  let k = raw.trim();
  k = k.replace(/^["'`]+|["'`]+$/g, '').trim();
  k = k.replace(/^(?:VITE_)?OPENROUTER_(?:API_)?KEY(?:_[123])?\s*=\s*/i, '').trim();
  k = k.replace(/^["'`]+|["'`]+$/g, '').trim();
  k = k.replace(/^Bearer\s+/i, '').trim();
  if (!k || k.length <= 5 || /^(undefined|null|none|your[_-]?key|placeholder|sk-or-v1-\.\.\.)/i.test(k)) {
    return '';
  }
  return k;
};

const isLikelyOpenRouterKey = (key) => {
  if (!key || typeof key !== 'string') return false;
  return key.startsWith('sk-or-') || key.startsWith('__AISTUD');
};

// Helper to obtain OpenRouter 3-key failover pool in priority order
const getOpenRouterKeyPool = (req) => {
  const candidates = [
    req?.headers?.['x-openrouter-key-1'],
    req?.headers?.['x-openrouter-key'],
    req?.headers?.['x-openrouter-key-2'],
    req?.headers?.['x-openrouter-key-3'],
    ...(Array.isArray(req?.body?.openrouterKeys) ? req.body.openrouterKeys : []),
    getDynamicEnv(['OPENROUTER_API_KEY_1', 'OPENROUTER_KEY_1', 'OPENROUTER_API_KEY', 'OPENROUTER_KEY', 'VITE_OPENROUTER_API_KEY_1']),
    getDynamicEnv(['OPENROUTER_API_KEY_2', 'OPENROUTER_KEY_2', 'VITE_OPENROUTER_API_KEY_2']),
    getDynamicEnv(['OPENROUTER_API_KEY_3', 'OPENROUTER_KEY_3', 'VITE_OPENROUTER_API_KEY_3']),
  ];

  const normalized = Array.from(
    new Set(candidates.map(normalizeOpenRouterKey).filter(Boolean))
  );

  // Prefer valid OpenRouter key formats so stale/malformed client keys never shadow valid server secrets
  const validFormat = normalized.filter(isLikelyOpenRouterKey);
  return validFormat.slice(0, 3);
};

// Supported free OpenRouter models
const OPENROUTER_FREE_MODELS = {
  'glm-5.3': 'z-ai/glm-5.3:free',
  'nemotron-3-ultra': 'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nemotron-3.5-super-vl': 'nvidia/nemotron-3.5-super-vl:free',
  'intellect-4': 'prime-intellect/intellect-4:free',
  'flint-1.1': 'recursive/flint-v1.1:free',
  'gemma-4-31b': 'google/gemma-4-31b-it:free',
  'particle-1': 'particle-ai/particle-1:free',
};

const NVIDIA_MODELS = {
  ultra: OPENROUTER_FREE_MODELS['nemotron-3-ultra'],
  vision: OPENROUTER_FREE_MODELS['nemotron-3.5-super-vl'],
  lightning: 'nvidia/nemotron-3.5-lightning:free',
};

const getOpenRouterModelCandidates = (requestedModel, options = {}) => {
  const envModel = getDynamicEnv(['OPENROUTER_MODEL', 'VITE_OPENROUTER_MODEL']);
  const candidates = [];

  if (requestedModel && typeof requestedModel === 'string') {
    const trimmed = requestedModel.trim();
    if (OPENROUTER_FREE_MODELS[trimmed]) {
      candidates.push(OPENROUTER_FREE_MODELS[trimmed]);
    } else if (trimmed === 'ionic') {
      candidates.push(OPENROUTER_FREE_MODELS['nemotron-3-ultra']);
    } else if (trimmed === 'iconic') {
      candidates.push(OPENROUTER_FREE_MODELS['glm-5.3']);
    } else if (trimmed.includes('/')) {
      candidates.push(trimmed);
    }
  }

  if (options?.hasImages && !candidates.includes(NVIDIA_MODELS.vision)) {
    candidates.unshift(NVIDIA_MODELS.vision);
  }

  if (envModel && envModel.includes('/')) {
    candidates.push(envModel);
  }

  candidates.push(
    OPENROUTER_FREE_MODELS['glm-5.3'],
    OPENROUTER_FREE_MODELS['nemotron-3-ultra'],
    OPENROUTER_FREE_MODELS['nemotron-3.5-super-vl'],
    OPENROUTER_FREE_MODELS['intellect-4'],
    OPENROUTER_FREE_MODELS['flint-1.1'],
    OPENROUTER_FREE_MODELS['gemma-4-31b'],
    OPENROUTER_FREE_MODELS['particle-1'],
    NVIDIA_MODELS.lightning
  );

  return Array.from(new Set(candidates.filter(Boolean)));
};

const getOpenRouterModel = (requestedModel, options = {}) => {
  return getOpenRouterModelCandidates(requestedModel, options)[0];
};

// Format messages for OpenRouter OpenAI-compatible API
const formatOpenRouterMessages = (rawMessages, systemInstruction) => {
  const messages = [];
  let sysText = systemInstruction || '';

  if (Array.isArray(rawMessages)) {
    for (const msg of rawMessages) {
      if (!msg) continue;
      if (msg.role === 'system') {
        if (!sysText) {
          sysText = typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content);
        }
        continue;
      }
      const role = (msg.role === 'assistant' || msg.role === 'model') ? 'assistant' : 'user';
      let content = '';
      if (typeof msg.content === 'string') {
        content = msg.content;
      } else if (Array.isArray(msg.content)) {
        content = msg.content.map(c => typeof c === 'string' ? c : (c.text || '')).join('\n');
      } else if (msg.content) {
        content = String(msg.content);
      }
      if (content) {
        messages.push({ role, content });
      }
    }
  }

  if (sysText) {
    messages.unshift({ role: 'system', content: sysText });
  }

  if (messages.length === 0) {
    messages.push({ role: 'user', content: 'Hello' });
  }

  return messages;
};

// Normalize Felo API keys
const normalizeFeloKey = (raw) => {
  if (typeof raw !== 'string') return '';
  let k = raw.trim();
  k = k.replace(/^["'`]+|["'`]+$/g, '').trim();
  k = k.replace(/^(?:VITE_)?FELO_(?:API_)?(?:KEY|TOKEN)\s*=\s*/i, '').trim();
  k = k.replace(/^["'`]+|["'`]+$/g, '').trim();
  k = k.replace(/^Bearer\s+/i, '').trim();
  if (!k || k.length <= 5 || /^(undefined|null|none|your[_-]?key|placeholder)/i.test(k)) {
    return '';
  }
  return k;
};

const getFeloApiKey = () => {
  const raw = getDynamicEnv(['FELO_API_KEY', 'FELO_KEY', 'FELO_API_TOKEN', 'VITE_FELO_API_KEY']);
  return normalizeFeloKey(raw);
};

const getFeloApiUrl = () => {
  const raw = getDynamicEnv(['FELO_API_URL', 'FELO_BASE_URL']) || 'https://openapi.felo.ai/api/v1';
  const cleaned = raw.trim().replace(/^["'`]+|["'`]+$/g, '').replace(/\/+$/, '');
  return cleaned.endsWith('/chat/completions') ? cleaned : `${cleaned}/chat/completions`;
};

const isFeloRequest = (model, provider) => {
  if (provider === 'felo') return true;
  if (typeof model === 'string' && /^subq-savant/i.test(model.trim())) return true;
  return false;
};

// Normalize Groq keys
const normalizeGroqKey = (raw) => {
  if (typeof raw !== 'string') return '';
  let k = raw.trim();
  k = k.replace(/^["'`]+|["'`]+$/g, '').trim();
  k = k.replace(/^(?:VITE_)?GROQ_(?:API_)?KEY(?:_[123])?\s*=\s*/i, '').trim();
  k = k.replace(/^["'`]+|["'`]+$/g, '').trim();
  k = k.replace(/^Bearer\s+/i, '').trim();
  if (!k || k.length <= 5 || /^(undefined|null|none|your[_-]?key|placeholder)/i.test(k)) {
    return '';
  }
  return k;
};

const getGroqKeyPool = () => {
  const candidates = [
    getDynamicEnv(['GROQ_API_KEY', 'GROQ_API_KEY_1', 'GROQ_KEY', 'VITE_GROQ_API_KEY']),
    getDynamicEnv(['GROQ_API_KEY_2', 'GROQ_KEY_2']),
    getDynamicEnv(['GROQ_API_KEY_3', 'GROQ_KEY_3']),
  ];
  return Array.from(new Set(candidates.map(normalizeGroqKey).filter(Boolean)));
};

const GROQ_MODELS = {
  'gpt-oss-120b': 'openai/gpt-oss-120b',
  'openai/gpt-oss-120b': 'openai/gpt-oss-120b',
  'gpt-oss-90b': 'openai/gpt-oss-120b',
  'openai/gpt-oss-90b': 'openai/gpt-oss-120b',
  'gpt-oss-20b': 'openai/gpt-oss-20b',
  'openai/gpt-oss-20b': 'openai/gpt-oss-20b',
};

const getGroqModelCandidates = (requestedModel) => {
  const trimmed = typeof requestedModel === 'string' ? requestedModel.trim() : '';
  const candidates = [];
  if (GROQ_MODELS[trimmed]) {
    candidates.push(GROQ_MODELS[trimmed]);
  }
  candidates.push('openai/gpt-oss-120b', 'openai/gpt-oss-20b');
  return Array.from(new Set(candidates));
};

const isGroqRequest = (model, provider) => {
  if (provider === 'groq') return true;
  if (typeof model === 'string' && (GROQ_MODELS[model.trim()] || model.startsWith('openai/gpt-oss-'))) return true;
  return false;
};

// Supported Gemini 2.5 - 3.5 models
const GEMINI_MODEL_MAP = {
  'gemini-3.5-flash': 'gemini-3.5-flash',
  'gemini-3.5-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-3.1-pro': 'gemini-3.1-pro-preview',
  'gemini-3.1-pro-preview': 'gemini-3.1-pro-preview',
  'gemini-3-flash': 'gemini-3-flash-preview',
  'gemini-3-flash-preview': 'gemini-3-flash-preview',
  'gemini-3.1-flash-lite': 'gemini-3.1-flash-lite',
  'gemini-2.5-pro': 'gemini-2.5-pro',
  'gemini-2.5-flash': 'gemini-2.5-flash',
  'gemini-2.5-flash-lite': 'gemini-2.5-flash-lite',
};

const isGeminiRequest = (model, provider) => {
  if (provider === 'gemini') return true;
  if (typeof model === 'string' && (GEMINI_MODEL_MAP[model.trim()] || /^gemini-(2\.5|3)/.test(model.trim()))) return true;
  return false;
};

// Helper to obtain Gemini client instance
const getGeminiClient = (req) => {
  const customKey = req?.headers?.['x-gemini-key'];
  const effectiveKey = customKey || getGeminiApiKey();
  if (effectiveKey) {
    return new GoogleGenAI({
      apiKey: effectiveKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
  }
  try {
    return new GoogleGenAI({
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
  } catch (e) {
    return null;
  }
};

// Map requested model to ordered Gemini candidates
const getGeminiModelCandidates = (requestedModel) => {
  const trimmed = typeof requestedModel === 'string' ? requestedModel.trim() : '';
  const candidates = [];
  if (GEMINI_MODEL_MAP[trimmed]) {
    candidates.push(GEMINI_MODEL_MAP[trimmed]);
  } else if (/^gemini-(2\.5|3)/.test(trimmed)) {
    candidates.push(trimmed);
  } else if (trimmed === 'ionic') {
    candidates.push('gemini-3.5-flash', 'gemini-3.1-pro-preview');
  }
  candidates.push('gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.1-flash-lite');
  return Array.from(new Set(candidates));
};

// Helper to format raw chat messages (plus optional images) into @google/genai contents
const formatGeminiContents = (rawMessages, images) => {
  const contents = [];
  if (Array.isArray(rawMessages)) {
    for (const msg of rawMessages) {
      if (!msg) continue;
      if (msg.role === 'system') continue;
      const role = (msg.role === 'assistant' || msg.role === 'model') ? 'model' : 'user';
      let text = '';
      if (typeof msg.content === 'string') {
        text = msg.content;
      } else if (Array.isArray(msg.content)) {
        text = msg.content.map(c => typeof c === 'string' ? c : (c.text || '')).join('\n');
      } else if (msg.content) {
        text = String(msg.content);
      }
      if (text) {
        contents.push({
          role,
          parts: [{ text }]
        });
      }
    }
  }
  if (contents.length === 0) {
    contents.push({ role: 'user', parts: [{ text: 'Hello' }] });
  }
  if (Array.isArray(images) && images.length > 0) {
    const imageParts = [];
    for (const img of images) {
      if (!img || !img.data || typeof img.data !== 'string') continue;
      const base64Data = img.data.includes(',') ? img.data.split(',')[1] : img.data;
      if (base64Data) {
        imageParts.push({
          inlineData: {
            mimeType: img.mimeType || 'image/png',
            data: base64Data
          }
        });
      }
    }
    if (imageParts.length > 0) {
      let lastUserIdx = -1;
      for (let i = contents.length - 1; i >= 0; i--) {
        if (contents[i].role === 'user') {
          lastUserIdx = i;
          break;
        }
      }
      if (lastUserIdx >= 0) {
        contents[lastUserIdx].parts = [...imageParts, ...contents[lastUserIdx].parts];
      } else {
        contents.push({ role: 'user', parts: [...imageParts, { text: 'Analyze the attached image.' }] });
      }
    }
  }
  return contents;
};

// POST /ask - Legacy proxy routed to OpenRouter NVIDIA 3-key pool (with Gemini fallback)
app.post('/ask', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: "Message is required" });

  const keyPool = getOpenRouterKeyPool(req);
  if (keyPool.length > 0) {
    const modelCandidates = getOpenRouterModelCandidates('iconic');
    const invalidKeyIndices = new Set();

    for (const mod of modelCandidates) {
      for (let idx = 0; idx < keyPool.length; idx++) {
        if (invalidKeyIndices.has(idx)) continue;
        try {
          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${keyPool[idx]}`,
              "HTTP-Referer": "https://gearstudio.space",
              "X-Title": "Gear Studio",
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: mod,
              messages: [{ role: 'user', content: String(message) }],
              stream: false
            })
          });

          if (response.status === 401 || response.status === 403) {
            invalidKeyIndices.add(idx);
            continue;
          }
          if (!response.ok) continue;

          const data = await response.json();
          const text = data.choices?.[0]?.message?.content || '';
          if (text) {
            return res.json({ text, model: mod, keyUsed: `Key ${idx + 1}` });
          }
        } catch (err) {
          console.warn(`OpenRouter /ask (${mod}, Key ${idx + 1}) failed:`, err.message);
        }
      }
    }
  }

  const client = getGeminiClient(req);
  if (!client) return res.status(500).json({ error: "No OpenRouter or Gemini API key configured in secrets." });

  const modelCandidates = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];
  for (const mod of modelCandidates) {
    try {
      const response = await client.models.generateContent({
        model: mod,
        contents: message
      });
      return res.json({ text: response.text || '' });
    } catch (err) {
      console.warn(`Ask model ${mod} attempt failed:`, err.message);
    }
  }
  res.status(500).json({ error: "Failed to generate answer" });
});

// Gemini stream handler
const handleGeminiStream = async (req, res) => {
  const { messages, model, systemInstruction, images } = req.body;
  const client = getGeminiClient(req);

  if (!client) {
    return res.status(500).json({ 
      error: "GEMINI_API_KEY is not configured on the server." 
    });
  }

  const modelCandidates = getGeminiModelCandidates(model);
  const contents = formatGeminiContents(messages, images);

  let systemInstructionText = systemInstruction || '';
  if (!systemInstructionText && Array.isArray(messages)) {
    const sysMsg = messages.find(m => m && m.role === 'system');
    if (sysMsg) systemInstructionText = sysMsg.content || '';
  }

  const config = {};
  if (systemInstructionText) {
    config.systemInstruction = systemInstructionText;
  }

  if (!res.headersSent) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
  }

  let streamedSuccessfully = false;
  let lastErr = null;

  for (const mod of modelCandidates) {
    try {
      const stream = await client.models.generateContentStream({
        model: mod,
        contents,
        config
      });

      let usageMetadata = null;
      for await (const chunk of stream) {
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
        if (chunk.usageMetadata) {
          usageMetadata = {
            promptTokens: Number(chunk.usageMetadata.promptTokenCount || 0),
            completionTokens: Number(chunk.usageMetadata.candidatesTokenCount || 0),
            totalTokens: Number(chunk.usageMetadata.totalTokenCount || 0)
          };
        }
      }
      if (usageMetadata && (usageMetadata.totalTokens > 0 || usageMetadata.promptTokens > 0 || usageMetadata.completionTokens > 0)) {
        res.write(`data: ${JSON.stringify({ usage: usageMetadata })}\n\n`);
      }
      res.write(`data: [DONE]\n\n`);
      res.end();
      streamedSuccessfully = true;
      break;
    } catch (err) {
      lastErr = err;
      console.warn(`Gemini fallback streaming attempt with ${mod} failed:`, err.message);
    }
  }

  if (!streamedSuccessfully) {
    if (!res.headersSent) {
      res.status(500).json({ error: lastErr?.message || "Failed to stream content from Gemini models" });
    } else {
      res.write(`data: ${JSON.stringify({ error: lastErr?.message || "Stream interrupted" })}\n\n`);
      res.write(`data: [DONE]\n\n`);
      res.end();
    }
  }
};

// Groq SSE Stream handler (GPT-OSS 120B / 20B)
const handleGroqStream = async (req, res) => {
  const { messages, model, systemInstruction } = req.body;
  const keyPool = getGroqKeyPool();

  if (keyPool.length === 0) {
    return res.status(503).json({
      error: "GROQ_API_KEY is not configured on the server yet. Add it in your server environment secrets or switch to a Gemini model."
    });
  }

  const modelCandidates = getGroqModelCandidates(model);
  const formattedMessages = formatOpenRouterMessages(messages, systemInstruction);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const attemptErrors = [];
  for (const selectedModel of modelCandidates) {
    for (let idx = 0; idx < keyPool.length; idx++) {
      const currentKey = keyPool[idx];
      let emittedAnyText = false;
      try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${currentKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: selectedModel,
            messages: formattedMessages,
            stream: true,
            stream_options: { include_usage: true },
            temperature: 0.7
          })
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          attemptErrors.push(`Groq Key ${idx + 1} [${selectedModel}] (HTTP ${response.status}): ${errorText.slice(0, 120)}`);
          continue;
        }

        if (!response.body) {
          attemptErrors.push(`Groq Key ${idx + 1} [${selectedModel}]: Empty response body`);
          continue;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let usageData = null;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            const dataStr = trimmed.slice(6).trim();
            if (dataStr === '[DONE]') break;
            try {
              const parsed = JSON.parse(dataStr);
              const usage = parsed.usage || parsed.x_groq?.usage;
              if (usage) {
                const pTok = Number(usage.prompt_tokens || 0);
                const cTok = Number(usage.completion_tokens || 0);
                const tTok = Number(usage.total_tokens || pTok + cTok);
                usageData = { promptTokens: pTok, completionTokens: cTok, totalTokens: tTok };
              }
              const textChunk = parsed.choices?.[0]?.delta?.content || '';
              if (textChunk) {
                emittedAnyText = true;
                res.write(`data: ${JSON.stringify({ text: textChunk })}\n\n`);
              }
            } catch {}
          }
        }

        if (!emittedAnyText) {
          attemptErrors.push(`Groq Key ${idx + 1} [${selectedModel}]: Stream ended without content`);
          continue;
        }

        if (usageData && usageData.totalTokens > 0) {
          res.write(`data: ${JSON.stringify({ usage: usageData })}\n\n`);
        }
        res.write(`data: [DONE]\n\n`);
        res.end();
        return;
      } catch (err) {
        attemptErrors.push(`Groq Key ${idx + 1} [${selectedModel}]: ${err.message}`);
        if (emittedAnyText) {
          res.write(`data: [DONE]\n\n`);
          res.end();
          return;
        }
      }
    }
  }

  const msg = attemptErrors[attemptErrors.length - 1] || 'Groq model request failed.';
  if (!res.headersSent) {
    res.status(502).json({ error: msg });
  } else {
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.write(`data: [DONE]\n\n`);
    res.end();
  }
};

// Groq non-streaming generate handler (GPT-OSS 120B / 20B)
const handleGroqGenerate = async (req, res) => {
  const { messages, model, systemInstruction } = req.body;
  const keyPool = getGroqKeyPool();

  if (keyPool.length === 0) {
    return res.status(503).json({
      error: "GROQ_API_KEY is not configured on the server yet. Add it in your server environment secrets or switch to a Gemini model."
    });
  }

  const modelCandidates = getGroqModelCandidates(model);
  const formattedMessages = formatOpenRouterMessages(messages, systemInstruction);
  const attemptErrors = [];

  for (const selectedModel of modelCandidates) {
    for (let idx = 0; idx < keyPool.length; idx++) {
      try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${keyPool[idx]}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: selectedModel,
            messages: formattedMessages,
            stream: false,
            temperature: 0.7
          })
        });
        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          attemptErrors.push(`Groq Key ${idx + 1} [${selectedModel}] (HTTP ${response.status}): ${errorText.slice(0, 120)}`);
          continue;
        }
        const data = await response.json();
        const text = data.choices?.[0]?.message?.content || '';
        if (text) {
          return res.json({ text, model: selectedModel, provider: 'groq' });
        }
        attemptErrors.push(`Groq Key ${idx + 1} [${selectedModel}]: Empty response`);
      } catch (err) {
        attemptErrors.push(`Groq Key ${idx + 1} [${selectedModel}]: ${err.message}`);
      }
    }
  }

  res.status(502).json({ error: attemptErrors[attemptErrors.length - 1] || 'Groq model request failed.' });
};

// Felo API SSE Stream handler (subq-savant-1.5)
const handleFeloStream = async (req, res) => {
  const { messages, model, systemInstruction } = req.body;
  const feloKey = getFeloApiKey();

  if (!feloKey) {
    return res.status(503).json({
      error: "FELO_API_KEY is not configured on the server yet. Add it in your server environment secrets to run subq-savant-1.5."
    });
  }

  const targetModel = (typeof model === 'string' && /^subq-savant/i.test(model.trim()))
    ? model.trim()
    : 'subq-savant-1.5';
  const endpoint = getFeloApiUrl();
  const formattedMessages = formatOpenRouterMessages(messages, systemInstruction);

  const sendRequest = async (includeUsage) => {
    const body = {
      model: targetModel,
      messages: formattedMessages,
      stream: true,
      temperature: 0.7
    };
    if (includeUsage) {
      body.stream_options = { include_usage: true };
    }
    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${feloKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
  };

  try {
    let response = await sendRequest(true);
    // Retry without stream_options if upstream rejects it
    if (response.status === 400) {
      const errPreview = await response.text().catch(() => '');
      if (/stream_options|include_usage/i.test(errPreview)) {
        response = await sendRequest(false);
      } else {
        return res.status(400).json({ error: `Felo API [${targetModel}] (HTTP 400): ${errPreview.slice(0, 200)}` });
      }
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return res.status(response.status >= 400 && response.status < 600 ? response.status : 502).json({
        error: `Felo API [${targetModel}] (HTTP ${response.status}): ${errorText.slice(0, 200)}`
      });
    }

    if (!response.body) {
      return res.status(502).json({ error: `Felo API [${targetModel}]: Empty response body` });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let usageData = null;
    let emittedAnyText = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) continue;
        const dataStr = trimmed.slice(6).trim();
        if (dataStr === '[DONE]') break;
        try {
          const parsed = JSON.parse(dataStr);
          if (parsed.error) {
            const errMsg = parsed.error.message || JSON.stringify(parsed.error);
            res.write(`data: ${JSON.stringify({ error: errMsg })}\n\n`);
            res.write(`data: [DONE]\n\n`);
            res.end();
            return;
          }
          if (parsed.usage) {
            const pTok = Number(parsed.usage.prompt_tokens || parsed.usage.input_tokens || 0);
            const cTok = Number(parsed.usage.completion_tokens || parsed.usage.output_tokens || 0);
            const tTok = Number(parsed.usage.total_tokens || pTok + cTok);
            usageData = { promptTokens: pTok, completionTokens: cTok, totalTokens: tTok };
          }
          const textChunk =
            parsed.choices?.[0]?.delta?.content ??
            parsed.choices?.[0]?.message?.content ??
            parsed.delta?.text ??
            '';
          if (textChunk) {
            emittedAnyText = true;
            res.write(`data: ${JSON.stringify({ text: textChunk })}\n\n`);
          }
        } catch {}
      }
    }

    if (!emittedAnyText && buffer.trim()) {
      try {
        const parsed = JSON.parse(buffer.trim());
        const fallbackText = parsed.choices?.[0]?.message?.content || '';
        if (fallbackText) {
          emittedAnyText = true;
          res.write(`data: ${JSON.stringify({ text: fallbackText })}\n\n`);
        }
        if (parsed.usage) {
          const pTok = Number(parsed.usage.prompt_tokens || 0);
          const cTok = Number(parsed.usage.completion_tokens || 0);
          const tTok = Number(parsed.usage.total_tokens || pTok + cTok);
          usageData = { promptTokens: pTok, completionTokens: cTok, totalTokens: tTok };
        }
      } catch {}
    }

    if (!emittedAnyText) {
      res.write(`data: ${JSON.stringify({ error: `Felo API [${targetModel}] returned an empty stream.` })}\n\n`);
    } else if (usageData && usageData.totalTokens > 0) {
      res.write(`data: ${JSON.stringify({ usage: usageData })}\n\n`);
    }
    res.write(`data: [DONE]\n\n`);
    res.end();
  } catch (err) {
    const msg = err?.message || 'Felo API request failed.';
    if (!res.headersSent) {
      res.status(502).json({ error: msg });
    } else {
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.write(`data: [DONE]\n\n`);
      res.end();
    }
  }
};

// Felo API non-streaming generate handler (subq-savant-1.5)
const handleFeloGenerate = async (req, res) => {
  const { messages, model, systemInstruction } = req.body;
  const feloKey = getFeloApiKey();

  if (!feloKey) {
    return res.status(503).json({
      error: "FELO_API_KEY is not configured on the server yet. Add it in your server environment secrets to run subq-savant-1.5."
    });
  }

  const targetModel = (typeof model === 'string' && /^subq-savant/i.test(model.trim()))
    ? model.trim()
    : 'subq-savant-1.5';
  const endpoint = getFeloApiUrl();
  const formattedMessages = formatOpenRouterMessages(messages, systemInstruction);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${feloKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: targetModel,
        messages: formattedMessages,
        stream: false,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return res.status(response.status >= 400 && response.status < 600 ? response.status : 502).json({
        error: `Felo API [${targetModel}] (HTTP ${response.status}): ${errorText.slice(0, 200)}`
      });
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';
    if (!text) {
      return res.status(502).json({ error: `Felo API [${targetModel}]: Empty response.` });
    }
    return res.json({ text, model: targetModel, provider: 'felo' });
  } catch (err) {
    return res.status(502).json({ error: err?.message || 'Felo API request failed.' });
  }
};

// OpenRouter SSE Stream handler (dispatches Felo / Gemini / Groq directly by provider)
const handleOpenRouterStream = async (req, res) => {
  const { messages, model, provider, systemInstruction, hasImages } = req.body;

  if (isFeloRequest(model, provider)) {
    return handleFeloStream(req, res);
  }
  if (isGroqRequest(model, provider)) {
    return handleGroqStream(req, res);
  }
  if (isGeminiRequest(model, provider)) {
    return handleGeminiStream(req, res);
  }

  const keyPool = getOpenRouterKeyPool(req);

  // If no OpenRouter keys configured, try Gemini fallback
  if (keyPool.length === 0) {
    const geminiClient = getGeminiClient(req);
    if (geminiClient) {
      return handleGeminiStream(req, res);
    }
    return res.status(500).json({ 
      error: "No OpenRouter API key found. Please configure OPENROUTER_API_KEY_1, OPENROUTER_API_KEY_2, or OPENROUTER_API_KEY_3 in environment or settings." 
    });
  }

  const modelCandidates = getOpenRouterModelCandidates(model, { hasImages: Boolean(hasImages) });
  const formattedMessages = formatOpenRouterMessages(messages, systemInstruction);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let streamedSuccessfully = false;
  const attemptErrors = [];
  const invalidKeyIndices = new Set();

  // Try each NVIDIA model candidate across the 3-key pool (Key 1 -> Key 2 -> Key 3)
  for (const selectedModel of modelCandidates) {
    for (let idx = 0; idx < keyPool.length; idx++) {
      if (invalidKeyIndices.has(idx)) continue;
      const currentKey = keyPool[idx];
      const keyLabel = `Key ${idx + 1}`;
      console.log(`[OpenRouter Stream] Attempting ${selectedModel} with ${keyLabel}...`);

      let emittedAnyText = false;
      try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${currentKey}`,
            "HTTP-Referer": "https://gearstudio.space",
            "X-Title": "Gear Studio",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: selectedModel,
            messages: formattedMessages,
            stream: true,
            stream_options: { include_usage: true },
            temperature: 0.7
          })
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          attemptErrors.push(`${keyLabel} [${selectedModel}] (HTTP ${response.status}): ${errorText.slice(0, 100)}`);
          if (response.status === 401 || response.status === 403) {
            invalidKeyIndices.add(idx);
          } else {
            console.warn(`[OpenRouter Stream] ${keyLabel} (${selectedModel}) failed (HTTP ${response.status}): ${errorText.slice(0, 150)}`);
          }
          continue;
        }

        if (!response.body) {
          attemptErrors.push(`${keyLabel} [${selectedModel}]: Response body is empty`);
          continue;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let streamError = null;

        let usageData = null;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            const dataStr = trimmed.slice(6).trim();
            if (dataStr === '[DONE]') break;
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.error) {
                streamError = parsed.error.message || JSON.stringify(parsed.error);
                break;
              }
              if (parsed.usage) {
                const pTok = Number(parsed.usage.prompt_tokens || 0);
                const cTok = Number(parsed.usage.completion_tokens || 0);
                const tTok = Number(parsed.usage.total_tokens || pTok + cTok);
                usageData = { promptTokens: pTok, completionTokens: cTok, totalTokens: tTok };
              }
              const textChunk = parsed.choices?.[0]?.delta?.content || '';
              if (textChunk) {
                emittedAnyText = true;
                res.write(`data: ${JSON.stringify({ text: textChunk })}\n\n`);
              }
            } catch (e) {}
          }
          if (streamError) break;
        }

        if (streamError && !emittedAnyText) {
          console.warn(`[OpenRouter Stream] ${keyLabel} (${selectedModel}) stream error: ${streamError}`);
          attemptErrors.push(`${keyLabel} [${selectedModel}]: ${streamError}`);
          continue;
        }

        if (!emittedAnyText) {
          attemptErrors.push(`${keyLabel} [${selectedModel}]: Stream ended without content`);
          continue;
        }

        if (usageData && usageData.totalTokens > 0) {
          res.write(`data: ${JSON.stringify({ usage: usageData })}\n\n`);
        }
        res.write(`data: [DONE]\n\n`);
        res.end();
        streamedSuccessfully = true;
        return;
      } catch (err) {
        console.warn(`[OpenRouter Stream] ${keyLabel} (${selectedModel}) request error:`, err.message);
        attemptErrors.push(`${keyLabel} [${selectedModel}]: ${err.message}`);
        if (emittedAnyText) {
          res.write(`data: [DONE]\n\n`);
          res.end();
          streamedSuccessfully = true;
          return;
        }
      }
    }
  }

  // If all OpenRouter keys/NVIDIA models failed, try Gemini fallback if available
  if (!streamedSuccessfully) {
    const geminiClient = getGeminiClient(req);
    if (geminiClient) {
      return handleGeminiStream(req, res);
    }

    const combinedMsg = `OpenRouter NVIDIA failover exhausted (${keyPool.length} key(s), ${modelCandidates.length} model(s) attempted):\n` + attemptErrors.join('\n');
    console.error(combinedMsg);
    if (!res.headersSent) {
      res.status(500).json({ error: combinedMsg });
    } else {
      res.write(`data: ${JSON.stringify({ error: combinedMsg })}\n\n`);
      res.write(`data: [DONE]\n\n`);
      res.end();
    }
  }
};

// Gemini generate handler
const handleGeminiGenerate = async (req, res) => {
  const { messages, model, systemInstruction, images } = req.body;
  const client = getGeminiClient(req);

  if (!client) {
    return res.status(500).json({ 
      error: "GEMINI_API_KEY is not configured on the server." 
    });
  }

  const modelCandidates = getGeminiModelCandidates(model);
  const contents = formatGeminiContents(messages, images);

  let systemInstructionText = systemInstruction || '';
  if (!systemInstructionText && Array.isArray(messages)) {
    const sysMsg = messages.find(m => m && m.role === 'system');
    if (sysMsg) systemInstructionText = sysMsg.content || '';
  }

  const config = {};
  if (systemInstructionText) {
    config.systemInstruction = systemInstructionText;
  }

  let lastErr = null;
  for (const mod of modelCandidates) {
    try {
      const response = await client.models.generateContent({
        model: mod,
        contents,
        config
      });
      return res.json({ text: response.text || '', model: mod });
    } catch (err) {
      lastErr = err;
      console.warn(`Gemini fallback generate attempt with ${mod} failed:`, err.message);
    }
  }

  res.status(500).json({ error: lastErr?.message || "Failed to generate response from Gemini models." });
};

// OpenRouter non-streaming generate handler (dispatches Felo / Gemini / Groq directly by provider)
const handleOpenRouterGenerate = async (req, res) => {
  const { messages, model, provider, systemInstruction, hasImages } = req.body;

  if (isFeloRequest(model, provider)) {
    return handleFeloGenerate(req, res);
  }
  if (isGroqRequest(model, provider)) {
    return handleGroqGenerate(req, res);
  }
  if (isGeminiRequest(model, provider)) {
    return handleGeminiGenerate(req, res);
  }

  const keyPool = getOpenRouterKeyPool(req);

  if (keyPool.length === 0) {
    const geminiClient = getGeminiClient(req);
    if (geminiClient) {
      return handleGeminiGenerate(req, res);
    }
    return res.status(500).json({ 
      error: "No OpenRouter API key found. Please configure OPENROUTER_API_KEY_1, OPENROUTER_API_KEY_2, or OPENROUTER_API_KEY_3." 
    });
  }

  const modelCandidates = getOpenRouterModelCandidates(model, { hasImages: Boolean(hasImages) });
  const formattedMessages = formatOpenRouterMessages(messages, systemInstruction);

  const attemptErrors = [];
  const invalidKeyIndices = new Set();

  for (const selectedModel of modelCandidates) {
    for (let idx = 0; idx < keyPool.length; idx++) {
      if (invalidKeyIndices.has(idx)) continue;
      const currentKey = keyPool[idx];
      const keyLabel = `Key ${idx + 1}`;
      console.log(`[OpenRouter Generate] Attempting ${selectedModel} with ${keyLabel}...`);

      try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${currentKey}`,
            "HTTP-Referer": "https://gearstudio.space",
            "X-Title": "Gear Studio",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: selectedModel,
            messages: formattedMessages,
            stream: false,
            temperature: 0.7
          })
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          attemptErrors.push(`${keyLabel} [${selectedModel}] (HTTP ${response.status}): ${errorText.slice(0, 100)}`);
          if (response.status === 401 || response.status === 403) {
            invalidKeyIndices.add(idx);
          } else {
            console.warn(`[OpenRouter Generate] ${keyLabel} (${selectedModel}) failed (HTTP ${response.status}):`, errorText.slice(0, 150));
          }
          continue;
        }

        const data = await response.json();
        if (data.error) {
          attemptErrors.push(`${keyLabel} [${selectedModel}]: ${data.error.message || JSON.stringify(data.error)}`);
          continue;
        }
        const text = data.choices?.[0]?.message?.content || '';
        if (!text) {
          attemptErrors.push(`${keyLabel} [${selectedModel}]: Empty response content`);
          continue;
        }
        return res.json({ text, model: selectedModel, keyUsed: keyLabel });
      } catch (err) {
        console.warn(`[OpenRouter Generate] ${keyLabel} (${selectedModel}) error:`, err.message);
        attemptErrors.push(`${keyLabel} [${selectedModel}]: ${err.message}`);
      }
    }
  }

  // Fallback to Gemini if OpenRouter keys failed
  const geminiClient = getGeminiClient(req);
  if (geminiClient) {
    return handleGeminiGenerate(req, res);
  }

  const combinedMsg = `OpenRouter NVIDIA generate failover exhausted (${keyPool.length} key(s), ${modelCandidates.length} model(s) attempted):\n` + attemptErrors.join('\n');
  res.status(500).json({ error: combinedMsg });
};

// Route mounting: universal provider-dispatched endpoints
app.post('/api/felo/stream', handleFeloStream);
app.post('/api/felo/generate', handleFeloGenerate);
app.post('/api/openrouter/stream', handleOpenRouterStream);
app.post('/api/openrouter/generate', handleOpenRouterGenerate);
app.post('/api/gemini/stream', handleOpenRouterStream);
app.post('/api/groq/stream', handleOpenRouterStream);
app.post('/api/gemini/generate', handleOpenRouterGenerate);
app.post('/api/groq/generate', handleOpenRouterGenerate);

// POST /api/secrets/test - Test secret/key connectivity
app.post('/api/secrets/test', async (req, res) => {
  const { type, key, secret, anonKey } = req.body || {};

  if (!key && type !== 'turso' && type !== 'libsql') {
    return res.status(400).json({ success: false, error: "Key value is required for testing." });
  }

  try {
    // OpenRouter Key Test against NVIDIA models
    if (type === 'openrouter' || type === 'ai') {
      const normalizedKey = normalizeOpenRouterKey(key);
      if (!normalizedKey || !isLikelyOpenRouterKey(normalizedKey)) {
        return res.status(400).json({
          success: false,
          error: "Invalid OpenRouter key format. OpenRouter API keys must start with 'sk-or-' (create one at openrouter.ai/keys)."
        });
      }

      const testModels = getOpenRouterModelCandidates('iconic');
      let lastError = "OpenRouter connection test failed";

      for (const testModel of testModels) {
        try {
          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${normalizedKey}`,
              "HTTP-Referer": "https://gearstudio.space",
              "X-Title": "Gear Studio",
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: testModel,
              messages: [{ role: "user", content: "Say ready" }],
              max_tokens: 16
            })
          });

          if (response.ok) {
            return res.json({
              success: true,
              message: `OpenRouter key verified with NVIDIA model (${testModel})!`,
              model: testModel
            });
          }

          const errData = await response.json().catch(() => ({}));
          lastError = errData?.error?.message || `OpenRouter returned HTTP ${response.status}`;
          if (response.status === 401 || response.status === 403) {
            break;
          }
        } catch (err) {
          lastError = err.message || lastError;
        }
      }

      return res.status(400).json({ success: false, error: lastError });
    }

    // Turso (libSQL) Connection Test
    if (type === 'turso' || type === 'libsql') {
      try {
        const suppliedUrl = key && key !== 'server-env' ? String(key) : '';
        const targetUrl = (suppliedUrl || getTursoUrl() || '').trim();
        const targetToken = (secret || anonKey || getTursoAuthToken() || '').trim();

        if (!targetUrl || !targetToken) {
          return res.status(400).json({
            success: false,
            error: "TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required."
          });
        }
        if (!isAllowedTursoUrl(targetUrl)) {
          return res.status(400).json({
            success: false,
            error: "Invalid Turso URL. Expected a public libsql:// or https:// database URL."
          });
        }

        const testDb = createClient({ url: targetUrl, authToken: targetToken });
        await testDb.execute('SELECT 1 AS ok');
        return res.json({ success: true, message: "Turso database connection verified!" });
      } catch (err) {
        return res.status(400).json({ success: false, error: err.message || "Turso connection test failed" });
      }
    }

    if (type === 'gemini' || type === 'engine' || type === 'groq') {
      try {
        const testClient = new GoogleGenAI({ apiKey: key });
        const response = await testClient.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: 'Say "ready"'
        });
        if (response && response.text) {
          return res.json({ success: true, message: "Gemini API key verified successfully! Engine is active." });
        }
      } catch (err) {
        return res.status(400).json({ success: false, error: err.message || "Gemini key verification failed" });
      }
    }

    if (type === 'spaceship') {
      const response = await fetch(`${SPACESHIP_API_URL}/domains/available`, {
        method: "POST",
        headers: {
          "X-API-Key": key,
          "X-API-Secret": secret || '',
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ domains: ["example-test-connection.com"] })
      });
      if (response.ok || response.status === 200 || response.status === 400) {
        return res.json({ success: true, message: "Spaceship credentials successfully connected!" });
      } else {
        const data = await response.json().catch(() => ({}));
        return res.status(400).json({ success: false, error: data.message || `Spaceship responded with status ${response.status}` });
      }
    }

    if (type === 'render') {
      const response = await fetch(`https://api.render.com/v1/services?limit=1`, {
        headers: { "Authorization": `Bearer ${key}` }
      });
      if (response.ok) {
        return res.json({ success: true, message: "Render API key connected successfully!" });
      } else {
        return res.status(400).json({ success: false, error: "Render API key invalid or unauthorized." });
      }
    }

    return res.json({ success: true, message: "Key configured successfully." });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message || "Connection test failed" });
  }
});

// API Routes
app.get('/api/config/public', (req, res) => {
  const openrouterPool = getOpenRouterKeyPool(req);
  const activeNvidiaModel = getOpenRouterModel('ionic');
  res.json({
    hasTurso: isTursoConfiguredServer(),
    openRouterKeyCount: openrouterPool.length,
    hasOpenRouter: openrouterPool.length > 0,
    activeModel: activeNvidiaModel,
    nvidiaModels: getOpenRouterModelCandidates('ionic'),
    hasGemini: !!getGeminiApiKey()
  });
});

app.get('/api/health', (req, res) => {
  const openrouterPool = getOpenRouterKeyPool(req);
  const groqPool = getGroqKeyPool();
  const hasFeloKey = !!getFeloApiKey();
  const hasGeminiKey = !!getGeminiApiKey();
  const nvidiaModels = getOpenRouterModelCandidates('ionic');
  res.json({ 
    status: 'ok', 
    turso: isTursoConfiguredServer(),
    hasEngineKey: hasFeloKey || openrouterPool.length > 0 || groqPool.length > 0 || hasGeminiKey,
    hasFeloKey,
    hasGeminiKey,
    hasGroqKey: groqPool.length > 0,
    engine: hasFeloKey ? 'felo' : (openrouterPool.length > 0 ? 'openrouter-nvidia' : (groqPool.length > 0 ? 'groq' : 'gemini')),
    activeModel: hasFeloKey ? 'subq-savant-1.5' : nvidiaModels[0],
    nvidiaModels,
    openrouterKeyCount: openrouterPool.length,
    groqKeyCount: groqPool.length,
    hasSpaceshipKey: !!SPACESHIP_API_KEY
  });
});

// Server-side Turso Auth Routes
app.post('/api/auth/signup', async (req, res) => {
  const db = getTursoClient();
  if (!db) return res.status(503).json({ error: 'Turso database is not configured on the server.' });

  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const rawUsername = String(req.body?.username || email.split('@')[0] || 'developer').trim();
  const username = rawUsername.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || `user_${crypto.randomBytes(3).toString('hex')}`;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  try {
    const existing = await db.execute({
      sql: 'SELECT user_id FROM user_info WHERE email = ? LIMIT 1',
      args: [email]
    });
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const userId = `usr_${crypto.randomBytes(10).toString('hex')}`;
    const finalUsername = username;
    const usernameCheck = await db.execute({
      sql: 'SELECT user_id FROM user_info WHERE username = ? LIMIT 1',
      args: [finalUsername]
    });
    const uniqueUsername = usernameCheck.rows.length > 0
      ? `${finalUsername.slice(0, 24)}_${crypto.randomBytes(2).toString('hex')}`
      : finalUsername;

    await db.execute({
      sql: `INSERT INTO user_info (user_id, username, email, password_hash)
            VALUES (?, ?, ?, ?)`,
      args: [userId, uniqueUsername, email, hashPassword(password)]
    });

    const { token } = await createUserSession(db, userId, req);
    return res.status(201).json({
      token,
      user: { id: userId, email, user_metadata: { username: uniqueUsername } }
    });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.post('/api/auth/signin', async (req, res) => {
  const db = getTursoClient();
  if (!db) return res.status(503).json({ error: 'Turso database is not configured on the server.' });

  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const result = await db.execute({
      sql: 'SELECT user_id, username, email, password_hash FROM user_info WHERE email = ? LIMIT 1',
      args: [email]
    });
    if (!result.rows.length) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const row = result.rows[0];
    if (!verifyPassword(password, String(row.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const { token } = await createUserSession(db, String(row.user_id), req);
    return res.json({
      token,
      user: {
        id: String(row.user_id),
        email: String(row.email),
        user_metadata: { username: String(row.username) }
      }
    });
  } catch (err) {
    console.error('Signin error:', err);
    return res.status(500).json({ error: 'Failed to sign in.' });
  }
});

app.get('/api/auth/me', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Not authenticated.' });
    return res.json({
      user: { id: user.id, email: user.email, user_metadata: { username: user.username } }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Session lookup failed.' });
  }
});

app.post('/api/auth/signout', async (req, res) => {
  const db = getTursoClient();
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (db && match) {
    try {
      await db.execute({
        sql: 'DELETE FROM user_sessions WHERE token_hash = ?',
        args: [hashToken(match[1].trim())]
      });
    } catch {}
  }
  return res.json({ success: true });
});

// Public space lookup by slug (serves non-private spaces only)
app.get('/api/db/public/space/:slug', async (req, res) => {
  const db = getTursoClient();
  if (!db) return res.status(503).json({ error: 'Turso database is not configured.' });
  const slug = String(req.params.slug || '').trim();
  if (!slug) return res.status(400).json({ error: 'Slug is required.' });

  try {
    const spaceRes = await db.execute({
      sql: `SELECT space_id, space_name, space_desc, deployment_url, slug, custom_domain, status, is_private, updated_at
            FROM users_spaces
            WHERE (slug = ? OR space_id = ?) AND is_private = 0
            LIMIT 1`,
      args: [slug, slug]
    });
    if (!spaceRes.rows.length) return res.status(404).json({ error: 'Space not found.' });
    const s = spaceRes.rows[0];
    const filesRes = await db.execute({
      sql: `SELECT path, name, code FROM codebase WHERE space_id = ? AND node_type = 'file'`,
      args: [String(s.space_id)]
    });
    return res.json({
      space: {
        id: String(s.space_id),
        name: String(s.space_name),
        description: s.space_desc ? String(s.space_desc) : null,
        updatedAt: String(s.updated_at),
        deploymentUrl: s.deployment_url ? String(s.deployment_url) : undefined,
        vercelProjectName: s.slug ? String(s.slug) : undefined,
        customDomain: s.custom_domain ? String(s.custom_domain) : undefined,
        status: String(s.status),
        isPrivate: Boolean(Number(s.is_private))
      },
      files: filesRes.rows.map(f => ({
        name: String(f.path || f.name),
        content: String(f.code || '')
      }))
    });
  } catch (err) {
    console.error('Public space fetch error:', err);
    return res.status(500).json({ error: 'Failed to load space.' });
  }
});

// Ownership-scoped Turso CRUD routes
app.get('/api/db/spaces', requireTursoAuth, async (req, res) => {
  try {
    const result = await req.tursoDb.execute({
      sql: `SELECT space_id, space_name, space_desc, deployment_url, slug, custom_domain, status, is_private, updated_at
            FROM users_spaces
            WHERE user_id = ?
            ORDER BY updated_at DESC`,
      args: [req.authUser.id]
    });
    return res.json({
      spaces: result.rows.map(s => ({
        id: String(s.space_id),
        name: String(s.space_name),
        description: s.space_desc ? String(s.space_desc) : undefined,
        updatedAt: String(s.updated_at),
        deploymentUrl: s.deployment_url ? String(s.deployment_url) : undefined,
        vercelProjectName: s.slug ? String(s.slug) : undefined,
        customDomain: s.custom_domain ? String(s.custom_domain) : undefined,
        status: String(s.status),
        isPrivate: Boolean(Number(s.is_private))
      }))
    });
  } catch (err) {
    console.error('List spaces error:', err);
    return res.status(500).json({ error: 'Failed to load spaces.' });
  }
});

app.get('/api/db/spaces/check-slug', requireTursoAuth, async (req, res) => {
  const slug = String(req.query.slug || '').trim().toLowerCase();
  const excludeId = String(req.query.excludeId || '').trim();
  if (!slug) return res.status(400).json({ error: 'Slug is required.' });
  try {
    const result = await req.tursoDb.execute({
      sql: 'SELECT space_id FROM users_spaces WHERE slug = ? AND space_id != ? LIMIT 1',
      args: [slug, excludeId]
    });
    return res.json({ available: result.rows.length === 0 });
  } catch {
    return res.status(500).json({ error: 'Failed to check slug.' });
  }
});

app.get('/api/db/spaces/:spaceId/files', requireTursoAuth, async (req, res) => {
  const spaceId = String(req.params.spaceId || '').trim();
  try {
    const own = await req.tursoDb.execute({
      sql: 'SELECT space_id FROM users_spaces WHERE space_id = ? AND user_id = ? LIMIT 1',
      args: [spaceId, req.authUser.id]
    });
    if (!own.rows.length) return res.status(404).json({ error: 'Space not found.' });

    const filesRes = await req.tursoDb.execute({
      sql: `SELECT path, name, code FROM codebase WHERE space_id = ? AND node_type = 'file' ORDER BY path ASC`,
      args: [spaceId]
    });
    return res.json({
      files: filesRes.rows.map(f => ({
        name: String(f.path || f.name),
        content: String(f.code || '')
      }))
    });
  } catch (err) {
    console.error('Load space files error:', err);
    return res.status(500).json({ error: 'Failed to load space files.' });
  }
});

app.get('/api/db/spaces/:spaceId/messages', requireTursoAuth, async (req, res) => {
  const spaceId = String(req.params.spaceId || '').trim();
  try {
    const own = await req.tursoDb.execute({
      sql: 'SELECT space_id FROM users_spaces WHERE space_id = ? AND user_id = ? LIMIT 1',
      args: [spaceId, req.authUser.id]
    });
    if (!own.rows.length) return res.status(404).json({ error: 'Space not found.' });

    const msgRes = await req.tursoDb.execute({
      sql: `SELECT message_id, request, response, prompt_tokens, completion_tokens, usage_tokens, response_time_ms, model_used, status, message_time
            FROM space_messages
            WHERE space_id = ?
            ORDER BY message_time ASC`,
      args: [spaceId]
    });
    return res.json({
      messages: msgRes.rows.map(m => {
        const isAi = m.response !== null && m.response !== undefined && String(m.request || '') === '';
        const promptTokens = Number(m.prompt_tokens || 0);
        const completionTokens = Number(m.completion_tokens || 0);
        const usageTokens = Number(m.usage_tokens || 0);
        const responseTimeMs = m.response_time_ms !== null && m.response_time_ms !== undefined ? Number(m.response_time_ms) : undefined;
        return {
          id: String(m.message_id),
          role: isAi ? 'ai' : 'user',
          text: isAi ? String(m.response || '') : String(m.request || ''),
          type: 'text',
          status: String(m.status || 'done'),
          ...(promptTokens > 0 ? { promptTokens } : {}),
          ...(completionTokens > 0 ? { completionTokens } : {}),
          ...(usageTokens > 0 ? { tokensUsed: usageTokens } : {}),
          ...(responseTimeMs !== undefined && responseTimeMs >= 0 ? { runtimeMs: responseTimeMs } : {}),
          ...(m.model_used ? { modelUsed: String(m.model_used) } : {})
        };
      })
    });
  } catch (err) {
    console.error('Load space messages error:', err);
    return res.status(500).json({ error: 'Failed to load messages.' });
  }
});

app.put('/api/db/spaces/:spaceId/sync', requireTursoAuth, async (req, res) => {
  const spaceId = String(req.params.spaceId || '').trim();
  const { space, files, messages } = req.body || {};
  if (!spaceId || !space) return res.status(400).json({ error: 'Space payload is required.' });

  const nowIso = new Date().toISOString();
  try {
    const existing = await req.tursoDb.execute({
      sql: 'SELECT user_id FROM users_spaces WHERE space_id = ? LIMIT 1',
      args: [spaceId]
    });
    if (existing.rows.length > 0 && String(existing.rows[0].user_id) !== req.authUser.id) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const slug = space.vercelProjectName ? String(space.vercelProjectName).trim().toLowerCase() : null;
    await req.tursoDb.execute({
      sql: `INSERT INTO users_spaces (space_id, user_id, space_name, space_desc, slug, deployment_url, custom_domain, is_private, status, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(space_id) DO UPDATE SET
              space_name = excluded.space_name,
              space_desc = excluded.space_desc,
              slug = excluded.slug,
              deployment_url = excluded.deployment_url,
              custom_domain = excluded.custom_domain,
              is_private = excluded.is_private,
              status = excluded.status,
              updated_at = excluded.updated_at`,
      args: [
        spaceId,
        req.authUser.id,
        String(space.name || 'Untitled Space'),
        space.description ? String(space.description) : null,
        slug,
        space.deploymentUrl ? String(space.deploymentUrl) : null,
        space.customDomain ? String(space.customDomain) : null,
        space.isPrivate === false ? 0 : 1,
        space.status === 'deployed' ? 'deployed' : 'draft',
        nowIso
      ]
    });

    if (Array.isArray(files)) {
      for (const f of files) {
        if (!f || !f.name) continue;
        const cleanPath = String(f.name).replace(/^\/+/, '');
        const baseName = cleanPath.split('/').pop() || cleanPath;
        const content = String(f.content || '');
        const nodeId = `file_${hashToken(`${spaceId}:${cleanPath}`).slice(0, 20)}`;
        await req.tursoDb.execute({
          sql: `INSERT INTO codebase (node_id, space_id, name, path, node_type, code, size_bytes, updated_by, updated_at)
                VALUES (?, ?, ?, ?, 'file', ?, ?, ?, ?)
                ON CONFLICT(space_id, path) DO UPDATE SET
                  name = excluded.name,
                  code = excluded.code,
                  size_bytes = excluded.size_bytes,
                  updated_by = excluded.updated_by,
                  version = codebase.version + 1,
                  updated_at = excluded.updated_at`,
          args: [nodeId, spaceId, baseName, cleanPath, content, Buffer.byteLength(content, 'utf8'), req.authUser.id, nowIso]
        });
      }
    }

    if (Array.isArray(messages)) {
      for (const m of messages) {
        if (!m || !m.id || !m.text || !String(m.text).trim()) continue;
        const isAi = m.role === 'ai';
        const status = ['loading', 'generating', 'done', 'error'].includes(m.status) ? m.status : 'done';
        const pTok = Math.max(0, Math.round(Number(m.promptTokens || 0)));
        const cTok = Math.max(0, Math.round(Number(m.completionTokens || 0)));
        const tTok = Math.max(0, Math.round(Number(m.tokensUsed || (pTok + cTok) || 0)));
        const runtimeMs = m.runtimeMs !== undefined && m.runtimeMs !== null && Number.isFinite(Number(m.runtimeMs))
          ? Math.max(0, Math.round(Number(m.runtimeMs)))
          : null;
        const modelUsed = m.modelUsed ? String(m.modelUsed) : null;
        await req.tursoDb.execute({
          sql: `INSERT INTO space_messages (message_id, space_id, user_id, request, response, prompt_tokens, completion_tokens, usage_tokens, response_time_ms, model_used, status, message_time)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(message_id) DO UPDATE SET
                  request = excluded.request,
                  response = excluded.response,
                  prompt_tokens = excluded.prompt_tokens,
                  completion_tokens = excluded.completion_tokens,
                  usage_tokens = excluded.usage_tokens,
                  response_time_ms = excluded.response_time_ms,
                  model_used = excluded.model_used,
                  status = excluded.status`,
          args: [String(m.id), spaceId, req.authUser.id, isAi ? '' : String(m.text), isAi ? String(m.text) : null, pTok, cTok, tTok, runtimeMs, modelUsed, status, nowIso]
        });
      }
    }

    return res.json({ success: true });
  } catch (err) {
    console.error('Space sync error:', err);
    return res.status(500).json({ error: 'Failed to sync space to Turso.' });
  }
});

app.delete('/api/db/spaces/:spaceId', requireTursoAuth, async (req, res) => {
  const spaceId = String(req.params.spaceId || '').trim();
  try {
    const result = await req.tursoDb.execute({
      sql: 'DELETE FROM users_spaces WHERE space_id = ? AND user_id = ?',
      args: [spaceId, req.authUser.id]
    });
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Space not found.' });
    }
    return res.json({ success: true });
  } catch (err) {
    console.error('Delete space error:', err);
    return res.status(500).json({ error: 'Failed to delete space.' });
  }
});

app.post('/api/db/deployments', requireTursoAuth, async (req, res) => {
  const { spaceId, url, inspectUrl, platform } = req.body || {};
  if (!spaceId || !url) return res.status(400).json({ error: 'spaceId and url are required.' });
  try {
    const own = await req.tursoDb.execute({
      sql: 'SELECT space_id FROM users_spaces WHERE space_id = ? AND user_id = ? LIMIT 1',
      args: [String(spaceId), req.authUser.id]
    });
    if (!own.rows.length) return res.status(404).json({ error: 'Space not found.' });

    const depId = `dep_${crypto.randomBytes(10).toString('hex')}`;
    const safePlatform = ['vercel', 'render', 'gear', 'custom'].includes(platform) ? platform : 'render';
    await req.tursoDb.execute({
      sql: `INSERT INTO deployments (deployment_id, space_id, user_id, platform, url, inspect_url, status)
            VALUES (?, ?, ?, ?, ?, ?, 'ready')`,
      args: [depId, String(spaceId), req.authUser.id, safePlatform, String(url), inspectUrl ? String(inspectUrl) : null]
    });
    return res.status(201).json({ success: true, id: depId });
  } catch (err) {
    console.error('Save deployment error:', err);
    return res.status(500).json({ error: 'Failed to save deployment.' });
  }
});

app.post('/api/db/usage', requireTursoAuth, async (req, res) => {
  const { spaceId, model, promptTokens, completionTokens } = req.body || {};
  try {
    const logId = `log_${crypto.randomBytes(10).toString('hex')}`;
    const pTok = Math.max(0, Number(promptTokens) || 0);
    const cTok = Math.max(0, Number(completionTokens) || 0);
    await req.tursoDb.execute({
      sql: `INSERT INTO usage_logs (log_id, user_id, space_id, model, provider, prompt_tokens, completion_tokens, total_tokens)
            VALUES (?, ?, ?, ?, 'openrouter', ?, ?, ?)`,
      args: [logId, req.authUser.id, spaceId ? String(spaceId) : null, String(model || 'iconic'), pTok, cTok, pTok + cTok]
    });
    return res.status(201).json({ success: true });
  } catch (err) {
    console.error('Usage log error:', err);
    return res.status(500).json({ error: 'Failed to log usage.' });
  }
});

app.get('/api/domains/check', async (req, res) => {
  const domain = req.query.domain;
  if (!domain) return res.status(400).json({ error: "Domain name is required." });
  
  try {
    const response = await fetch(`${SPACESHIP_API_URL}/domains/available`, {
      method: "POST",
      headers: {
        "X-API-Key": SPACESHIP_API_KEY || '',
        "X-API-Secret": SPACESHIP_API_SECRET || '',
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ domains: [domain] })
    });
    const data = await response.json();
    const result = data[0] || data.items?.[0];
    res.status(response.status).json(result || { error: "No data" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/deploy', async (req, res) => {
  const { name, files, platform } = req.body;
  
  if (platform === 'render') {
    if (!RENDER_API_KEY) return res.status(500).json({ error: "RENDER_API_KEY not configured" });
    
    try {
      // Render typically deploys from GitHub. 
      // For a "direct" deploy, we might just be triggering a deploy of an existing service
      // or providing instructions. For now, let's assume we're triggering a deploy.
      const response = await fetch(`https://api.render.com/v1/services`, {
        headers: {
          "Authorization": `Bearer ${RENDER_API_KEY}`,
          "Accept": "application/json"
        }
      });
      const services = await response.json();
      const service = services.find(s => s.service.name === name);
      
      if (service) {
        const deployRes = await fetch(`https://api.render.com/v1/services/${service.service.id}/deploys`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${RENDER_API_KEY}`,
            "Content-Type": "application/json"
          }
        });
        const deployData = await deployRes.json();
        return res.json({ url: service.service.serviceDetails.url, inspectUrl: `https://dashboard.render.com/static/${service.service.id}` });
      } else {
        return res.status(404).json({ error: "Render service not found. Please create it first in the Render dashboard." });
      }
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  // Default to Vercel for now if no platform or vercel
  const vercelFiles = files.map(f => ({ file: f.name, data: f.content }));
  
  try {
    const response = await fetch(`https://api.vercel.com/v13/deployments${VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : ''}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${VERCEL_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: name || "gear-studio-deployment",
        files: vercelFiles,
        projectSettings: { framework: null }
      })
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Vite middleware for development (disabled on Vercel serverless)
let vite = null;
if (!isVercel && process.env.NODE_ENV !== "production") {
  const { createServer: createViteServer } = await import('vite');
  vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else if (!isVercel) {
  // Serve static files from the Vite build directory
  app.use(express.static(distPath));
}

// Dynamic Space Serving (The "Folder" approach) & SPA Routing Fallback
app.get('*', async (req, res, next) => {
  const host = req.headers.host || '';
  const pathName = req.path;
  if (pathName.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found.' });
  }
  const slug = pathName.split('/')[1];
  const reserved = ['api', 'chat', 'editor', 'dashboard', 'integrations', 'auth', 'domains', 'view', 'static', 'assets', 'favicon', 'manifest', 'logo', 'robots.txt', 'ask'];

  const tursoDb = getTursoClient();
  if (!reserved.includes(slug) && !pathName.includes('.') && tursoDb) {
    try {
      const isMainDomain = host.includes('gearstudio.space') || host.includes('onrender.com') || host.includes('localhost');
      const spaceRes = isMainDomain
        ? await tursoDb.execute({
            sql: `SELECT space_id FROM users_spaces WHERE slug = ? AND is_private = 0 LIMIT 1`,
            args: [slug]
          })
        : await tursoDb.execute({
            sql: `SELECT space_id FROM users_spaces WHERE custom_domain = ? AND is_private = 0 LIMIT 1`,
            args: [host]
          });

      const space = spaceRes.rows[0];
      if (space) {
        const filesRes = await tursoDb.execute({
          sql: `SELECT path, name, code FROM codebase WHERE space_id = ? AND node_type = 'file'`,
          args: [String(space.space_id)]
        });
        const filesData = filesRes.rows.map(f => ({
          file_name: String(f.path || f.name),
          content: String(f.code || '')
        }));

        const html = generateCombinedCode(filesData);
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(html);
      }
    } catch (error) {
      console.error("Space Serving Error:", error);
    }
  }

  // Fallback to index.html for SPA routing
  if (process.env.NODE_ENV !== "production" && vite) {
    try {
      let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
      template = await vite.transformIndexHtml(req.originalUrl, template);
      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send(template);
    } catch (e) {
      return next(e);
    }
  }

  res.sendFile(path.join(distPath, 'index.html'));
});

function generateCombinedCode(spaceFiles) {
  const htmlFile = spaceFiles.find(f => f.file_name === 'index.html');
  let html = htmlFile?.content || '<div id="root"></div>';
  
  let bodyContent = html;
  let headContent = '';
  
  if (html.includes('<head')) {
    const headMatch = html.match(/<head[^>]*>([\s\S]*)<\/head>/i);
    if (headMatch) headContent = headMatch[1];
  }
  
  if (html.includes('<body')) {
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
    if (bodyMatch) bodyContent = bodyMatch[1];
  }

  // Load environment variables from .env.json if present
  const envObj = {};
  const envFile = spaceFiles.find(f => f.file_name === '.env.json');
  if (envFile) {
    try {
      const parsed = JSON.parse(envFile.content);
      if (Array.isArray(parsed)) {
        parsed.forEach(item => {
          if (item && item.name && item.value) {
            envObj[item.name] = item.value;
          }
        });
      }
    } catch (e) {}
  }

  // Strip redundant script tags pointing to workspace files
  const localFileNames = spaceFiles.map(f => f.file_name);
  const cleanWorkspaceScriptTags = (contentStr) => {
    let res = contentStr;
    localFileNames.forEach(fn => {
      if (!fn) return;
      const escaped = fn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`<script[^>]*src=['"](?:\\.\\/)?${escaped}['"][^>]*>[\\s\\S]*?<\\/script>`, 'gi');
      res = res.replace(regex, '');
    });
    res = res.replace(/import\.meta\.env/g, '(window.importMetaEnv || window.process.env || window.ENV)');
    return res;
  };

  headContent = cleanWorkspaceScriptTags(headContent);
  bodyContent = cleanWorkspaceScriptTags(bodyContent);

  const cssFiles = spaceFiles.filter(f => f.file_name.endsWith('.css'));
  const cssContent = cssFiles.map(f => `/* ${f.file_name} */\n${f.content}`).join('\n\n');

  const jsFiles = spaceFiles.filter(f => f.file_name.endsWith('.js') || f.file_name.endsWith('.ts') || f.file_name.endsWith('.tsx'));
  const scripts = jsFiles.map(f => `
    <script type="module" data-filename="${f.file_name}">
      ${f.content
        .replace(/import\s+.*?\s+from\s+['"].*?['"];?/g, '')
        .replace(/import\.meta\.env/g, '(window.importMetaEnv || window.process.env || window.ENV)')
      }
    </script>
  `).join('\n');

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <script>
          (function() {
            var env = ${JSON.stringify(envObj)};
            
            // Polyfill process and process.env
            window.process = window.process || {};
            window.process.env = Object.assign({}, window.process.env || {}, env);
            globalThis.process = window.process;
            
            // Polyfill importMetaEnv
            window.importMetaEnv = Object.assign({}, window.importMetaEnv || {}, env);
            globalThis.importMetaEnv = window.importMetaEnv;
            
            // Polyfill window.ENV and window.__ENV__
            window.ENV = Object.assign({}, window.ENV || {}, env);
            window.__ENV__ = Object.assign({}, window.__ENV__ || {}, env);
            globalThis.ENV = window.ENV;
            globalThis.__ENV__ = window.__ENV__;
            
            // Universal secret getter helpers for project code
            window.getSecret = function(name, fallback) {
              if (!name) return '';
              return (window.process?.env && window.process.env[name]) || window.ENV[name] || fallback || '';
            };
            window.getEnv = window.getSecret;
            globalThis.getSecret = window.getSecret;
            globalThis.getEnv = window.getEnv;
            
            // Expose directly on global scope
            var reserved = ['location', 'document', 'window', 'top', 'parent', 'self', 'length', 'name', 'status', 'origin', 'history', 'customElements'];
            for (var k in env) {
              if (k && !reserved.includes(k)) {
                try {
                  window[k] = env[k];
                  globalThis[k] = env[k];
                } catch(e) {}
              }
            }
            
            var secretKeys = Object.keys(env);
            if (secretKeys.length > 0) {
              console.log('⚡ [Gear Live Environment] ' + secretKeys.length + ' secret(s) injected into runtime:', secretKeys);
            }
            
            try {
              window.dispatchEvent(new CustomEvent('gear:env-ready', { detail: env }));
            } catch(e) {}
          })();
        </script>
        <script src="https://cdn.tailwindcss.com"></script>
        <script src="https://unpkg.com/lucide@latest"></script>
        ${headContent}
        <style>
          ${cssContent}
          body { margin: 0; padding: 0; background: #000; color: #fff; min-height: 100vh; }
          #root { min-height: 100vh; }
          .markdown-body { color: inherit; }
        </style>
      </head>
      <body>
        ${bodyContent}
        ${scripts}
        <script type="module">
          lucide.createIcons();
        </script>
      </body>
    </html>
  `;
}

if (!isVercel) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
