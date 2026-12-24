
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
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

// Dynamic secret resolvers
const getGeminiApiKey = () => getDynamicEnv(['GEMINI_API_KEY', 'VITE_GEMINI_API_KEY', 'API_KEY']);
const getSupabaseUrl = () => getDynamicEnv(['VITE_SUPABASE_URL', 'SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']);
const getSupabaseKey = () => getDynamicEnv(['VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY', 'SUPABASE_KEY', 'VITE_SUPABASE_KEY', 'SUPABASE_API_KEY']);

const VERCEL_TOKEN = process.env.VERCEL_TOKEN || '';
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID || '';
const RENDER_API_KEY = process.env.RENDER_API_KEY || '';
const SPACESHIP_API_KEY = process.env.SPACESHIP_API_KEY || '';
const SPACESHIP_API_SECRET = process.env.SPACESHIP_API_SECRET || '';
const SPACESHIP_API_URL = (process.env.SPACESHIP_API_URL || "https://api.spaceship.com/v1").replace(/\/$/, "");

// Helper to obtain OpenRouter 3-key failover pool in priority order
const getOpenRouterKeyPool = (req) => {
  const headerKey1 = req?.headers?.['x-openrouter-key-1'] || req?.headers?.['x-openrouter-key'];
  const headerKey2 = req?.headers?.['x-openrouter-key-2'];
  const headerKey3 = req?.headers?.['x-openrouter-key-3'];
  const bodyKeys = Array.isArray(req?.body?.openrouterKeys) ? req.body.openrouterKeys : [];

  const envKey1 = getDynamicEnv(['OPENROUTER_API_KEY_1', 'VITE_OPENROUTER_API_KEY_1', 'OPENROUTER_KEY_1', 'OPENROUTER_API_KEY', 'OPENROUTER_KEY']);
  const envKey2 = getDynamicEnv(['OPENROUTER_API_KEY_2', 'VITE_OPENROUTER_API_KEY_2', 'OPENROUTER_KEY_2']);
  const envKey3 = getDynamicEnv(['OPENROUTER_API_KEY_3', 'VITE_OPENROUTER_API_KEY_3', 'OPENROUTER_KEY_3']);

  const rawKeys = [
    headerKey1 || envKey1,
    headerKey2 || envKey2,
    headerKey3 || envKey3,
    ...bodyKeys
  ];

  return Array.from(
    new Set(
      rawKeys
        .map(k => (typeof k === 'string' ? k.trim() : ''))
        .filter(k => k && k !== 'undefined' && k !== 'null' && k.length > 5)
    )
  ).slice(0, 3);
};

// Default NVIDIA Nemotron models available via OpenRouter
const NVIDIA_MODELS = {
  ultra: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  vision: 'nvidia/nemotron-3.5-super-vl:free',
  lightning: 'nvidia/nemotron-3.5-lightning:free',
};

const getOpenRouterModelCandidates = (requestedModel, options = {}) => {
  const envModel = getDynamicEnv(['OPENROUTER_MODEL', 'VITE_OPENROUTER_MODEL']);
  const candidates = [];

  if (requestedModel && typeof requestedModel === 'string' && requestedModel.includes('/')) {
    candidates.push(requestedModel.trim());
  }
  if (envModel && envModel.includes('/')) {
    candidates.push(envModel);
  }

  if (options?.hasImages) {
    candidates.push(NVIDIA_MODELS.vision, NVIDIA_MODELS.ultra, NVIDIA_MODELS.lightning);
  } else if (requestedModel === 'ionic') {
    candidates.push(NVIDIA_MODELS.ultra, NVIDIA_MODELS.vision, NVIDIA_MODELS.lightning);
  } else {
    candidates.push(NVIDIA_MODELS.lightning, NVIDIA_MODELS.ultra, NVIDIA_MODELS.vision);
  }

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

// Helper to obtain Gemini client instance (secondary fallback)
const getGeminiClient = (req) => {
  const customKey = req?.headers?.['x-gemini-key'] || req?.headers?.['x-groq-key'];
  const effectiveKey = customKey || getGeminiApiKey();
  if (effectiveKey) {
    return new GoogleGenAI({ apiKey: effectiveKey });
  }
  try {
    return new GoogleGenAI();
  } catch (e) {
    return null;
  }
};

// Map requested model to candidates:
const getGeminiModelCandidates = (requestedModel) => {
  if (requestedModel === 'ionic' || requestedModel === 'gemini-3-flash' || requestedModel === 'gemini-3-flash-preview') {
    return ['gemini-3.8-flash', 'gemini-3.1-pro-preview'];
  }
  return ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];
};

// Helper to format raw chat messages into @google/genai contents
const formatGeminiContents = (rawMessages) => {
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

// Fallback Gemini stream handler
const handleGeminiStream = async (req, res) => {
  const { messages, model, systemInstruction } = req.body;
  const client = getGeminiClient(req);

  if (!client) {
    return res.status(500).json({ 
      error: "No AI API key found. Please configure OpenRouter or Gemini credentials." 
    });
  }

  const modelCandidates = getGeminiModelCandidates(model);
  const contents = formatGeminiContents(messages);

  let systemInstructionText = systemInstruction || '';
  if (!systemInstructionText && Array.isArray(messages)) {
    const sysMsg = messages.find(m => m && m.role === 'system');
    if (sysMsg) systemInstructionText = sysMsg.content || '';
  }

  const config = {};
  if (systemInstructionText) {
    config.systemInstruction = systemInstructionText;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let streamedSuccessfully = false;
  let lastErr = null;

  for (const mod of modelCandidates) {
    try {
      const stream = await client.models.generateContentStream({
        model: mod,
        contents,
        config
      });

      for await (const chunk of stream) {
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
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

// OpenRouter SSE Stream handler with sequential 3-key failover across NVIDIA models
const handleOpenRouterStream = async (req, res) => {
  const { messages, model, systemInstruction, hasImages } = req.body;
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
            temperature: 0.7
          })
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          console.warn(`[OpenRouter Stream] ${keyLabel} (${selectedModel}) failed (HTTP ${response.status}): ${errorText.slice(0, 150)}`);
          attemptErrors.push(`${keyLabel} [${selectedModel}] (HTTP ${response.status}): ${errorText.slice(0, 100)}`);
          if (response.status === 401 || response.status === 403) {
            invalidKeyIndices.add(idx);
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
      console.warn('[OpenRouter] All OpenRouter keys/models exhausted. Falling back to server Gemini client...');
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

// Fallback Gemini generate handler
const handleGeminiGenerate = async (req, res) => {
  const { messages, model, systemInstruction } = req.body;
  const client = getGeminiClient(req);

  if (!client) {
    return res.status(500).json({ 
      error: "No AI API key found. Please verify your API keys." 
    });
  }

  const modelCandidates = getGeminiModelCandidates(model);
  const contents = formatGeminiContents(messages);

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

// OpenRouter non-streaming generate handler with sequential 3-key failover across NVIDIA models
const handleOpenRouterGenerate = async (req, res) => {
  const { messages, model, systemInstruction, hasImages } = req.body;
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
          console.warn(`[OpenRouter Generate] ${keyLabel} (${selectedModel}) failed (HTTP ${response.status}):`, errorText.slice(0, 150));
          attemptErrors.push(`${keyLabel} [${selectedModel}] (HTTP ${response.status}): ${errorText.slice(0, 100)}`);
          if (response.status === 401 || response.status === 403) {
            invalidKeyIndices.add(idx);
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
    console.warn('[OpenRouter] All OpenRouter keys/models exhausted. Falling back to Gemini generate...');
    return handleGeminiGenerate(req, res);
  }

  const combinedMsg = `OpenRouter NVIDIA generate failover exhausted (${keyPool.length} key(s), ${modelCandidates.length} model(s) attempted):\n` + attemptErrors.join('\n');
  res.status(500).json({ error: combinedMsg });
};

// Route mounting: OpenRouter primary with universal aliases
app.post('/api/openrouter/stream', handleOpenRouterStream);
app.post('/api/openrouter/generate', handleOpenRouterGenerate);
app.post('/api/gemini/stream', handleOpenRouterStream);
app.post('/api/groq/stream', handleOpenRouterStream);
app.post('/api/gemini/generate', handleOpenRouterGenerate);
app.post('/api/groq/generate', handleOpenRouterGenerate);

// POST /api/secrets/test - Test secret/key connectivity
app.post('/api/secrets/test', async (req, res) => {
  const { type, key, secret, anonKey } = req.body;
  
  if (!key) {
    return res.status(400).json({ success: false, error: "Key value is required for testing." });
  }

  try {
    // OpenRouter Key Test against NVIDIA models
    if (type === 'openrouter' || type === 'ai') {
      const testModels = getOpenRouterModelCandidates('iconic');
      let lastError = "OpenRouter connection test failed";

      for (const testModel of testModels) {
        try {
          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${key.trim()}`,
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

    // Supabase Connection Test
    if (type === 'supabase') {
      try {
        const targetUrl = (secret || key || '').trim().replace(/\/$/, "");
        const effectiveUrl = targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}`;
        const effectiveKey = (anonKey || (secret ? key : '') || '').trim();

        if (!effectiveKey) {
          return res.status(400).json({ success: false, error: "Supabase Anon Key is required to test connection." });
        }

        const response = await fetch(`${effectiveUrl}/rest/v1/`, {
          headers: {
            "apikey": effectiveKey,
            "Authorization": `Bearer ${effectiveKey}`
          }
        });

        if (response.ok || response.status === 200 || response.status === 404) {
          return res.json({ success: true, message: "Supabase project reachable and credentials verified!" });
        } else if (response.status === 401) {
          return res.status(400).json({ success: false, error: "Supabase URL reachable, but Anon Key was rejected (Unauthorized)." });
        } else {
          return res.status(400).json({ success: false, error: `Supabase responded with HTTP ${response.status}` });
        }
      } catch (err) {
        return res.status(400).json({ success: false, error: err.message || "Supabase connection test failed" });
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
  const sbUrl = getSupabaseUrl();
  const sbKey = getSupabaseKey();
  const activeNvidiaModel = getOpenRouterModel('ionic');
  res.json({
    supabaseUrl: sbUrl,
    supabaseAnonKey: sbKey,
    hasSupabase: !!(sbUrl && sbKey),
    openRouterKeyCount: openrouterPool.length,
    hasOpenRouter: openrouterPool.length > 0,
    activeModel: activeNvidiaModel,
    nvidiaModels: getOpenRouterModelCandidates('ionic'),
    hasGemini: !!getGeminiApiKey()
  });
});

app.get('/api/health', (req, res) => {
  const openrouterPool = getOpenRouterKeyPool(req);
  const sbUrl = getSupabaseUrl();
  const nvidiaModels = getOpenRouterModelCandidates('ionic');
  res.json({ 
    status: 'ok', 
    supabase: !!sbUrl,
    hasEngineKey: openrouterPool.length > 0 || !!getGeminiApiKey(),
    engine: openrouterPool.length > 0 ? 'openrouter-nvidia' : 'gemini',
    activeModel: nvidiaModels[0],
    nvidiaModels,
    openrouterKeyCount: openrouterPool.length,
    hasSpaceshipKey: !!SPACESHIP_API_KEY
  });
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

// Vite middleware for development
let vite = null;
if (process.env.NODE_ENV !== "production") {
  const { createServer: createViteServer } = await import('vite');
  vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  // Serve static files from the Vite build directory
  app.use(express.static(distPath));
}

// Dynamic Space Serving (The "Folder" approach) & SPA Routing Fallback
app.get('*', async (req, res, next) => {
  const host = req.headers.host || '';
  const pathName = req.path;
  const slug = pathName.split('/')[1];
  const reserved = ['api', 'chat', 'editor', 'dashboard', 'integrations', 'auth', 'domains', 'view', 'static', 'assets', 'favicon', 'manifest', 'logo', 'robots.txt', 'ask'];

  const sbUrl = getSupabaseUrl();
  const sbKey = getSupabaseKey();
  if (!reserved.includes(slug) && !pathName.includes('.') && sbUrl) {
    try {
      const isMainDomain = host.includes('gearstudio.space') || host.includes('onrender.com') || host.includes('localhost');
      let filter = isMainDomain ? `vercel_project_name=eq.${slug}` : `custom_domain=eq.${host}`;
      
      const spaceRes = await fetch(`${sbUrl}/rest/v1/spaces?${filter}&select=*`, {
        headers: { "apikey": sbKey, "Authorization": `Bearer ${sbKey}` }
      });
      const spaces = await spaceRes.json();
      const space = spaces && spaces[0];

      if (space) {
        const filesRes = await fetch(`${sbUrl}/rest/v1/space_files?space_id=eq.${space.id}&select=file_name,content`, {
          headers: { "apikey": sbKey, "Authorization": `Bearer ${sbKey}` }
        });
        const filesData = await filesRes.json();
        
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

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
