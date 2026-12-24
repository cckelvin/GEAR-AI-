import { AIModel, FileData } from "../types";
import { AI_MODELS, AI_MODEL_LIST, DEFAULT_AI_MODEL, resolveAIModelId } from "../data/extensions";

function getOpenRouterModelCandidates(activeModel: AIModel, hasImages: boolean): string[] {
  const resolved = resolveAIModelId(activeModel);
  const selected = AI_MODELS[resolved];
  const ordered: string[] = [];

  if (hasImages && !selected?.supportsVision) {
    ordered.push('nvidia/nemotron-3.5-super-vl:free');
  }
  if (selected?.openrouterId) {
    ordered.push(selected.openrouterId);
  }
  for (const m of AI_MODEL_LIST) {
    if (!ordered.includes(m.openrouterId)) {
      ordered.push(m.openrouterId);
    }
  }
  return ordered;
}

function normalizeOpenRouterKey(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  let k = raw.trim();
  k = k.replace(/^["'`]+|["'`]+$/g, '').trim();
  k = k.replace(/^(?:VITE_)?OPENROUTER_(?:API_)?KEY(?:_[123])?\s*=\s*/i, '').trim();
  k = k.replace(/^["'`]+|["'`]+$/g, '').trim();
  k = k.replace(/^Bearer\s+/i, '').trim();
  if (!k || k.length <= 5 || /^(undefined|null|none|your[_-]?key|placeholder|sk-or-v1-\.\.\.)/i.test(k)) {
    return '';
  }
  return k;
}

export function getEffectiveOpenRouterKeys(): string[] {
  const keys: string[] = [];

  // Read user-configured 3-key pool from localStorage & active space env.
  // Server-side env keys (OPENROUTER_API_KEY_1/2/3) are resolved directly by server.js.
  if (typeof window !== 'undefined') {
    const k1 = normalizeOpenRouterKey(localStorage.getItem('gear_openrouter_key_1') || localStorage.getItem('gear_openrouter_key'));
    const k2 = normalizeOpenRouterKey(localStorage.getItem('gear_openrouter_key_2'));
    const k3 = normalizeOpenRouterKey(localStorage.getItem('gear_openrouter_key_3'));
    if (k1) keys.push(k1);
    if (k2) keys.push(k2);
    if (k3) keys.push(k3);

    const currentSpaceId = localStorage.getItem('gear_current_space_id');
    if (currentSpaceId) {
      try {
        const storedEnv = localStorage.getItem(`gear_env_${currentSpaceId}`);
        if (storedEnv) {
          const parsed = JSON.parse(storedEnv);
          if (Array.isArray(parsed)) {
            const found1 = parsed.find((v: any) => v && ['OPENROUTER_API_KEY_1', 'OPENROUTER_API_KEY', 'OPENROUTER_KEY'].includes(v.name?.toUpperCase()));
            const found2 = parsed.find((v: any) => v && v.name?.toUpperCase() === 'OPENROUTER_API_KEY_2');
            const found3 = parsed.find((v: any) => v && v.name?.toUpperCase() === 'OPENROUTER_API_KEY_3');
            const e1 = normalizeOpenRouterKey(found1?.value);
            const e2 = normalizeOpenRouterKey(found2?.value);
            const e3 = normalizeOpenRouterKey(found3?.value);
            if (e1 && !keys.includes(e1)) keys.unshift(e1);
            if (e2 && !keys.includes(e2)) keys.push(e2);
            if (e3 && !keys.includes(e3)) keys.push(e3);
          }
        }
      } catch (e) {}
    }
  }

  return Array.from(new Set(keys.filter(k => k.startsWith('sk-or-')))).slice(0, 3);
}

export function getEffectiveGeminiApiKeys(): string[] {
  const keys: string[] = [];

  if (import.meta.env.VITE_GEMINI_API_KEY) keys.push(import.meta.env.VITE_GEMINI_API_KEY);
  if (import.meta.env.VITE_GEAR_API) keys.push(import.meta.env.VITE_GEAR_API);

  if (typeof window !== 'undefined') {
    // Check current space env variables
    const currentSpaceId = localStorage.getItem('gear_current_space_id');
    if (currentSpaceId) {
      try {
        const storedEnv = localStorage.getItem(`gear_env_${currentSpaceId}`);
        if (storedEnv) {
          const parsed = JSON.parse(storedEnv);
          if (Array.isArray(parsed)) {
            const foundKey = parsed.find(
              (v: any) => v && ['GEMINI_API_KEY', 'GEMINI_KEY', 'VITE_GEMINI_API_KEY', 'API_KEY', 'GEAR_API'].includes(v.name?.toUpperCase())
            );
            if (foundKey && foundKey.value && foundKey.value.trim()) {
              keys.unshift(foundKey.value.trim());
            }
          }
        }
      } catch (e) {}
    }

    // Check all stored space env variables and localStorage
    try {
      const localGeminiKey = localStorage.getItem('gear_gemini_key') || localStorage.getItem('gear_api_key');
      if (localGeminiKey) keys.push(localGeminiKey.trim());

      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('gear_env_')) {
          const stored = localStorage.getItem(k);
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              parsed.forEach((v: any) => {
                if (v && ['GEMINI_API_KEY', 'GEMINI_KEY', 'API_KEY'].includes(v.name?.toUpperCase()) && v.value?.trim()) {
                  if (!keys.includes(v.value.trim())) {
                    keys.push(v.value.trim());
                  }
                }
              });
            }
          }
        }
      }
    } catch (e) {}
  }

  return keys.filter(k => k && k !== 'undefined' && k !== 'null' && k.length > 5);
}

export function getEffectiveApiKeys(): string[] {
  return getEffectiveGeminiApiKeys();
}

export function getEffectiveGroqApiKeys(): string[] {
  return getEffectiveGeminiApiKeys();
}

export function getSystemInstruction(settings?: {
  assistantName?: string;
  userName?: string;
  tone?: string;
  length?: string;
  emojiLevel?: string;
  customRules?: string;
  activeModel?: AIModel;
}): string {
  const assistant = settings?.assistantName || "Gear Studio AI";
  const user = settings?.userName || "Developer";
  const customRules = settings?.customRules || "";

  return `You are ${assistant}, an expert full-stack software engineer and collaborative coding assistant pairing with ${user}.

CONVERSATIONAL ASSISTANT & EXECUTION GUIDELINES:
1. Conversational & Direct:
   - Always respond directly to what the user is asking.
   - When a user asks a question, reports an issue, or asks why something is not working (e.g. "why is it not working"), answer conversationally and explain the diagnosis naturally before/while resolving it:
     For example: "Lemme check that... okay, the reason why you're seeing [specific behavior/random characters] in the code is because [clear reason]. I'll fix that by [clear reconfiguration/solution]..."
   - NO SCOPE DECLARATION: NEVER output "Scope Declaration", "**What I can build**", or "**What I can't do from here**" headers or canned boilerplate disclaimers.

2. Code Generation in Blocks:
   - When providing, creating, or modifying code, ALWAYS format it in structured markdown blocks clearly labeled with the exact file path:
     \`\`\`html:index.html
     <!-- code -->
     \`\`\`
     \`\`\`css:styles.css
     /* styling */
     \`\`\`
     \`\`\`javascript:main.js
     // logic
     \`\`\`
     \`\`\`json:data.json
     {}
     \`\`\`
   - For targeted updates or surgical fixes to existing files, you may also use patch blocks:
     \`\`\`patch:path/to/file.ext
     <<<<<<< SEARCH
     ...
     =======
     ...
     >>>>>>>
     \`\`\`

3. Step Marker Syntax:
   - Before outputting code blocks, use brief natural progress indicators or step tags:
     \`[step: Description of action]\` or \`📄 Creating path/to/file.ext\`
   - The workspace UI automatically visualizes these as clean collapsible step groups.

4. Multi-File Architecture:
   - Organize code into clean modular files:
     • index.html: HTML skeleton with containers, Tailwind CDN, Lucide icons, and module script tags.
     • styles.css: Custom CSS, layout styles, and animations.
     • main.js: App initialization, state management, event listeners, and module imports.
     • src/components/*.js: Reusable UI component modules.
     • src/utils/*.js: Helper functions and API utilities.
   - Do NOT dump all application logic into a single monolithic file.

5. Strict Code Retention:
   - When modifying an existing file or making a fix, PRESERVE all existing working features, UI elements, event listeners, functions, and styling.
   - NEVER drop code or replace working sections with "// rest of code here".

6. Standalone Browser-Ready Runtime:
   - Use HTML, Tailwind CSS, and Lucide icons (via ESM.sh: \`https://esm.sh/lucide\`).
   - Run directly in the browser preview without compilation steps.
   - Do NOT generate React/JSX (\`App.tsx\`). Use standard web APIs and DOM manipulation for interactivity.
${customRules ? `\nAdditional Custom Rules: "${customRules}"` : ''}`;
}

export const SYSTEM_INSTRUCTION = getSystemInstruction();

/**
 * Applies surgical patch blocks (<<<<<<< SEARCH ... ======= ... >>>>>>>) to an existing file's content
 */
export function applySurgicalPatch(originalContent: string, patchText: string): string {
  const patchBlockRegex = /<<<<<<< SEARCH\r?\n([\s\S]*?)\r?\n=======\r?\n([\s\S]*?)\r?\n>>>>>>>/g;
  let result = originalContent;
  let match: RegExpExecArray | null;

  while ((match = patchBlockRegex.exec(patchText)) !== null) {
    const searchBlock = match[1];
    const replaceBlock = match[2];

    if (result.includes(searchBlock)) {
      result = result.replace(searchBlock, replaceBlock);
    } else {
      const searchLines = searchBlock.split(/\r?\n/).map(l => l.trimEnd());
      const resultLines = result.split(/\r?\n/);
      
      let foundIndex = -1;
      for (let i = 0; i <= resultLines.length - searchLines.length; i++) {
        let matchLines = true;
        for (let j = 0; j < searchLines.length; j++) {
          if (resultLines[i + j].trimEnd() !== searchLines[j]) {
            matchLines = false;
            break;
          }
        }
        if (matchLines) {
          foundIndex = i;
          break;
        }
      }

      if (foundIndex !== -1) {
        const before = resultLines.slice(0, foundIndex);
        const after = resultLines.slice(foundIndex + searchLines.length);
        result = [...before, replaceBlock, ...after].join('\n');
      }
    }
  }

  return result;
}

export async function generateCodeResponseStream(
  prompt: string, 
  images?: { data: string, mimeType: string, name?: string }[],
  files?: FileData[],
  history: { role: "user" | "model"; parts: { text: string }[] }[] = [],
  settings?: {
    assistantName?: string;
    userName?: string;
    tone?: string;
    length?: string;
    emojiLevel?: string;
    customRules?: string;
    activeModel?: AIModel;
  },
  envVars?: { name: string, value: string }[],
  spaceInfo?: { spaceId?: string, spaceName?: string }
): Promise<AsyncIterable<{ text: string }>> {
  const activeModel = resolveAIModelId(settings?.activeModel || DEFAULT_AI_MODEL);
  const targetModel = AI_MODELS[activeModel].openrouterId;

  let contextPrompt = prompt;
  if (files && files.length > 0) {
    const filesContext = files.map(f => `File: ${f.name} (${f.content.split('\n').length} lines)\n\`\`\`\n${f.content}\n\`\`\``).join('\n\n');
    contextPrompt = `[ACTIVE PROJECT CONTEXT - Space: "${spaceInfo?.spaceName || 'Active Workspace'}"]\nTotal Workspace Files: ${files.length}\nFiles List: ${files.map(f => f.name).join(', ')}\n\nCurrent Workspace Content:\n${filesContext}\n\n[PERSISTENT MEMORY & MULTI-FILE ARCHITECTURE MANDATE]:\n• Preserve existing working code, features, and structure cleanly.\n• PUSH CODE INTO SEPARATE DEDICATED FILES: Split features into modular files (index.html, styles.css, main.js, src/components/*.js, src/utils/*.js). Never dump monolithic code into a single file.\n• Output each file in a labeled code block (\`\`\`language:path/to/file.ext).\n\nUser Request: ${prompt || 'Analyze and build the requested application.'}`;
  } else if (spaceInfo?.spaceName) {
    contextPrompt = `[ACTIVE PROJECT CONTEXT - Space: "${spaceInfo.spaceName}"]\n\n[MULTI-FILE ARCHITECTURE MANDATE]: PUSH CODE INTO SEPARATE FILES across index.html, styles.css, main.js, and modular files in src/components/ and src/utils/. Output each file in a labeled block.\n\nUser Request: ${prompt || 'Analyze and build the requested application.'}`;
  }

  // Extract available space secrets
  let secretNames: string[] = [];
  if (envVars && envVars.length > 0) {
    secretNames = envVars.map(v => v.name).filter(Boolean);
  } else if (files) {
    const envFile = files.find(f => f.name === '.env.json');
    if (envFile) {
      try {
        const parsed = JSON.parse(envFile.content);
        if (Array.isArray(parsed)) {
          secretNames = parsed.map((p: any) => p.name).filter(Boolean);
        }
      } catch (e) {}
    }
  }

  if (secretNames.length > 0) {
    contextPrompt += `\n\n[INBUILT ENVIRONMENT & SECRETS READY IN RUNTIME]:
The active space has these environment variables/secrets configured and auto-injected:
${secretNames.map(s => `• ${s} -> accessible via: process.env.${s} || window.ENV?.${s} || window.getSecret('${s}')`).join('\n')}

MANDATORY CODING DIRECTIVE:
When writing or updating JavaScript code that uses these keys or APIs, ALWAYS call them via 'process.env.VARIABLE_NAME' or 'window.getSecret("VARIABLE_NAME")'.
DO NOT leave placeholder strings or empty values. The runtime injects these values directly.`;
  } else {
    contextPrompt += `\n\n[INBUILT ENVIRONMENT CALLING CONVENTION]:
Whenever writing code that accesses APIs, backend services, or secrets, ALWAYS access them via 'process.env.KEY_NAME', 'window.ENV?.KEY_NAME', or 'window.getSecret("KEY_NAME")' so the user can supply them in the Environment & Secrets tab.`;
  }

  if (images && images.length > 0) {
    contextPrompt = `[MULTIMODAL FILE & VISION ANALYSIS]: ${images.length} file/image attachment(s) provided. Perform visual and structural analysis (UI layout, typography, colors, component hierarchy, text OCR, interactions) and generate/update the workspace code accordingly.\n\n` + contextPrompt;
  }

  const systemInstruction = getSystemInstruction(settings);
  const geminiKeys = getEffectiveGeminiApiKeys();
  const effectiveGeminiKey = geminiKeys[0] || '';
  const openRouterKeys = getEffectiveOpenRouterKeys();

  const messagesPayload: { role: string; content: string }[] = [];
  history.forEach(h => {
    const role = h.role === 'model' ? 'model' : 'user';
    const text = h.parts.map(p => p.text).join('\n');
    if (text) {
      messagesPayload.push({ role, content: text });
    }
  });
  messagesPayload.push({ role: 'user', content: contextPrompt });

  const hasImages = Boolean(images && images.length > 0);
  const nvidiaModels = getOpenRouterModelCandidates(activeModel, hasImages);

  // 1. Try server streaming endpoint with OpenRouter 3-key NVIDIA pool
  let lastServerError = '';
  try {
    const serverRes = await fetch('/api/openrouter/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(openRouterKeys[0] ? { 'x-openrouter-key-1': openRouterKeys[0] } : {}),
        ...(openRouterKeys[1] ? { 'x-openrouter-key-2': openRouterKeys[1] } : {}),
        ...(openRouterKeys[2] ? { 'x-openrouter-key-3': openRouterKeys[2] } : {}),
        ...(openRouterKeys[0] ? { 'x-openrouter-key': openRouterKeys[0] } : {}),
        ...(effectiveGeminiKey ? { 'x-gemini-key': effectiveGeminiKey } : {})
      },
      body: JSON.stringify({
        messages: messagesPayload,
        systemInstruction,
        model: targetModel,
        hasImages,
        openrouterKeys: openRouterKeys
      })
    });

    if (serverRes.ok) {
      async function* serverStreamIterator() {
        const reader = serverRes.body?.getReader();
        if (!reader) return;
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              const dataStr = trimmed.slice(6).trim();
              if (dataStr === '[DONE]') return;
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.error) {
                  throw new Error(parsed.error);
                }
                if (parsed.text) {
                  yield { text: parsed.text };
                }
              } catch (e: any) {
                if (e?.message && !(e instanceof SyntaxError)) {
                  throw e;
                }
              }
            }
          }
        }
      }
      return serverStreamIterator();
    } else {
      const errBody = await serverRes.json().catch(() => null);
      lastServerError = errBody?.error || `Server returned HTTP ${serverRes.status}`;
    }
  } catch (e: any) {
    lastServerError = e?.message || 'Unable to reach /api/openrouter/stream';
    console.warn('Server streaming via /api/openrouter/stream failed:', lastServerError);
  }

  // 2. Direct client fallback with OpenRouter 3-Key Failover (Key 1 -> Key 2 -> Key 3) across NVIDIA models
  if (openRouterKeys.length > 0) {
    const formattedOpenRouterMessages = [
      ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
      ...messagesPayload.map(m => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.content
      }))
    ];
    const invalidKeyIndices = new Set<number>();

    for (const nvidiaModel of nvidiaModels) {
      for (let i = 0; i < openRouterKeys.length; i++) {
        if (invalidKeyIndices.has(i)) continue;
        const activeKey = openRouterKeys[i];
        try {
          const directRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${activeKey}`,
              'HTTP-Referer': 'https://gearstudio.space',
              'X-Title': 'Gear Studio',
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: nvidiaModel,
              messages: formattedOpenRouterMessages,
              stream: true,
              temperature: 0.7
            })
          });

          if (directRes.ok && directRes.body) {
            async function* directOpenRouterStreamIterator() {
              const reader = directRes.body!.getReader();
              const decoder = new TextDecoder();
              let buffer = '';

              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                  const trimmed = line.trim();
                  if (trimmed.startsWith('data: ')) {
                    const dataStr = trimmed.slice(6).trim();
                    if (dataStr === '[DONE]') return;
                    try {
                      const parsed = JSON.parse(dataStr);
                      const chunk = parsed.choices?.[0]?.delta?.content || '';
                      if (chunk) {
                        yield { text: chunk };
                      }
                    } catch (e) {}
                  }
                }
              }
            }
            return directOpenRouterStreamIterator();
          } else {
            if (directRes.status === 401 || directRes.status === 403) {
              invalidKeyIndices.add(i);
            }
            console.warn(`Direct OpenRouter streaming Key ${i + 1} (${nvidiaModel}) returned HTTP ${directRes.status}. Failing over...`);
          }
        } catch (err: any) {
          console.warn(`Direct OpenRouter streaming Key ${i + 1} (${nvidiaModel}) failed:`, err?.message || err);
        }
      }
    }
  }

  // 3. Direct client fallback with effectiveGeminiKey if OpenRouter keys not available
  if (effectiveGeminiKey) {
    const directModels = (activeModel === 'nemotron-3-ultra' || activeModel === 'intellect-4')
      ? ['gemini-3.8-flash', 'gemini-3.1-pro-preview']
      : ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];

    for (const mod of directModels) {
      try {
        const contents = messagesPayload.map(m => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.content }]
        }));

        const directRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${mod}:streamGenerateContent?alt=sse&key=${effectiveGeminiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined
          })
        });

        if (directRes.ok) {
          async function* directStreamIterator() {
            const reader = directRes.body?.getReader();
            if (!reader) return;
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop() || '';

              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('data: ')) {
                  const dataStr = trimmed.slice(6).trim();
                  if (dataStr === '[DONE]') return;
                  try {
                    const parsed = JSON.parse(dataStr);
                    const delta = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    if (delta) {
                      yield { text: delta };
                    }
                  } catch (e) {}
                }
              }
            }
          }
          return directStreamIterator();
        }
      } catch (err) {
        console.warn(`Direct streaming with ${mod} failed:`, err);
      }
    }
  }

  throw new Error(lastServerError || "OpenRouter NVIDIA engine is unavailable. Please check your 3 OpenRouter API keys in environment or settings.");
}

export async function generateCodeResponse(
  prompt: string, 
  images?: { data: string, mimeType: string, name?: string }[],
  files?: FileData[],
  history: { role: "user" | "model"; parts: { text: string }[] }[] = [],
  settings?: {
    assistantName?: string;
    userName?: string;
    tone?: string;
    length?: string;
    emojiLevel?: string;
    customRules?: string;
    activeModel?: AIModel;
  },
  envVars?: { name: string, value: string }[],
  spaceInfo?: { spaceId?: string, spaceName?: string }
): Promise<string> {
  const activeModel = resolveAIModelId(settings?.activeModel || DEFAULT_AI_MODEL);
  const targetModel = AI_MODELS[activeModel].openrouterId;

  let contextPrompt = prompt;
  if (files && files.length > 0) {
    const filesContext = files.map(f => `File: ${f.name} (${f.content.split('\n').length} lines)\n\`\`\`\n${f.content}\n\`\`\``).join('\n\n');
    contextPrompt = `[ACTIVE PROJECT CONTEXT - Space: "${spaceInfo?.spaceName || 'Active Workspace'}"]\nTotal Workspace Files: ${files.length}\nFiles List: ${files.map(f => f.name).join(', ')}\n\nCurrent Workspace Content:\n${filesContext}\n\n[PERSISTENT MEMORY & MULTI-FILE ARCHITECTURE MANDATE]:\n• Preserve existing working code, features, and structure cleanly.\n• PUSH CODE INTO SEPARATE DEDICATED FILES: Split features into modular files (index.html, styles.css, main.js, src/components/*.js, src/utils/*.js). Never dump monolithic code into a single file.\n• Output each file in a labeled code block (\`\`\`language:path/to/file.ext).\n\nUser Request: ${prompt || 'Analyze and build the requested application.'}`;
  } else if (spaceInfo?.spaceName) {
    contextPrompt = `[ACTIVE PROJECT CONTEXT - Space: "${spaceInfo.spaceName}"]\n\n[MULTI-FILE ARCHITECTURE MANDATE]: PUSH CODE INTO SEPARATE FILES across index.html, styles.css, main.js, and modular files in src/components/ and src/utils/. Output each file in a labeled block.\n\nUser Request: ${prompt || 'Analyze and build the requested application.'}`;
  }

  // Extract available space secrets
  let secretNames: string[] = [];
  if (envVars && envVars.length > 0) {
    secretNames = envVars.map(v => v.name).filter(Boolean);
  } else if (files) {
    const envFile = files.find(f => f.name === '.env.json');
    if (envFile) {
      try {
        const parsed = JSON.parse(envFile.content);
        if (Array.isArray(parsed)) {
          secretNames = parsed.map((p: any) => p.name).filter(Boolean);
        }
      } catch (e) {}
    }
  }

  if (secretNames.length > 0) {
    contextPrompt += `\n\n[INBUILT ENVIRONMENT & SECRETS READY IN RUNTIME]:
The active space has these environment variables/secrets configured and auto-injected:
${secretNames.map(s => `• ${s} -> accessible via: process.env.${s} || window.ENV?.${s} || window.getSecret('${s}')`).join('\n')}

MANDATORY CODING DIRECTIVE:
When writing or updating JavaScript code that uses these keys or APIs, ALWAYS call them via 'process.env.VARIABLE_NAME' or 'window.getSecret("VARIABLE_NAME")'.
DO NOT leave placeholder strings or empty values. The runtime injects these values directly.`;
  } else {
    contextPrompt += `\n\n[INBUILT ENVIRONMENT CALLING CONVENTION]:
Whenever writing code that accesses APIs, backend services, or secrets, ALWAYS access them via 'process.env.KEY_NAME', 'window.ENV?.KEY_NAME', or 'window.getSecret("KEY_NAME")' so the user can easily supply them in the Environment & Secrets tab.`;
  }

  if (images && images.length > 0) {
    contextPrompt = `[MULTIMODAL FILE & VISION ANALYSIS]: ${images.length} file/image attachment(s) provided. Perform visual and structural analysis (UI layout, typography, colors, component hierarchy, text OCR, interactions) and generate/update the workspace code accordingly.\n\n` + contextPrompt;
  }

  const systemInstruction = getSystemInstruction(settings);
  const geminiKeys = getEffectiveGeminiApiKeys();
  const effectiveGeminiKey = geminiKeys[0] || '';
  const openRouterKeys = getEffectiveOpenRouterKeys();

  const messagesPayload: { role: string; content: string }[] = [];
  history.forEach(h => {
    const role = h.role === 'model' ? 'model' : 'user';
    const text = h.parts.map(p => p.text).join('\n');
    if (text) {
      messagesPayload.push({ role, content: text });
    }
  });
  messagesPayload.push({ role: 'user', content: contextPrompt });

  const hasImages = Boolean(images && images.length > 0);
  const nvidiaModels = getOpenRouterModelCandidates(activeModel, hasImages);

  // 1. Try server generate endpoint with OpenRouter 3-key NVIDIA pool
  let lastServerError = '';
  try {
    const serverRes = await fetch('/api/openrouter/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(openRouterKeys[0] ? { 'x-openrouter-key-1': openRouterKeys[0] } : {}),
        ...(openRouterKeys[1] ? { 'x-openrouter-key-2': openRouterKeys[1] } : {}),
        ...(openRouterKeys[2] ? { 'x-openrouter-key-3': openRouterKeys[2] } : {}),
        ...(openRouterKeys[0] ? { 'x-openrouter-key': openRouterKeys[0] } : {}),
        ...(effectiveGeminiKey ? { 'x-gemini-key': effectiveGeminiKey } : {})
      },
      body: JSON.stringify({
        messages: messagesPayload,
        systemInstruction,
        model: targetModel,
        hasImages,
        openrouterKeys: openRouterKeys
      })
    });

    if (serverRes.ok) {
      const data = await serverRes.json();
      return data.text || '';
    } else {
      const errBody = await serverRes.json().catch(() => null);
      lastServerError = errBody?.error || `Server returned HTTP ${serverRes.status}`;
    }
  } catch (e: any) {
    lastServerError = e?.message || 'Unable to reach /api/openrouter/generate';
    console.warn('Server generate via /api/openrouter/generate failed:', lastServerError);
  }

  // 2. Direct client fallback with OpenRouter 3-Key Failover (Key 1 -> Key 2 -> Key 3) across NVIDIA models
  if (openRouterKeys.length > 0) {
    const formattedOpenRouterMessages = [
      ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
      ...messagesPayload.map(m => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.content
      }))
    ];
    const invalidKeyIndices = new Set<number>();

    for (const nvidiaModel of nvidiaModels) {
      for (let i = 0; i < openRouterKeys.length; i++) {
        if (invalidKeyIndices.has(i)) continue;
        const activeKey = openRouterKeys[i];
        try {
          const directRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${activeKey}`,
              'HTTP-Referer': 'https://gearstudio.space',
              'X-Title': 'Gear Studio',
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: nvidiaModel,
              messages: formattedOpenRouterMessages,
              stream: false,
              temperature: 0.7
            })
          });

          if (directRes.ok) {
            const directData = await directRes.json();
            const text = directData.choices?.[0]?.message?.content || '';
            if (text) return text;
          } else {
            if (directRes.status === 401 || directRes.status === 403) {
              invalidKeyIndices.add(i);
            }
            console.warn(`Direct OpenRouter generate Key ${i + 1} (${nvidiaModel}) returned HTTP ${directRes.status}. Failing over...`);
          }
        } catch (directErr: any) {
          console.warn(`Direct OpenRouter generate Key ${i + 1} (${nvidiaModel}) failed:`, directErr?.message || directErr);
        }
      }
    }
  }

  // 3. Direct client fallback with effectiveGeminiKey
  if (effectiveGeminiKey) {
    const directModels = (activeModel === 'nemotron-3-ultra' || activeModel === 'intellect-4')
      ? ['gemini-3.8-flash', 'gemini-3.1-pro-preview']
      : ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];

    for (const mod of directModels) {
      try {
        const contents = messagesPayload.map(m => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.content }]
        }));

        const directRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${mod}:generateContent?key=${effectiveGeminiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined
          })
        });

        if (directRes.ok) {
          const directData = await directRes.json();
          return directData.candidates?.[0]?.content?.parts?.[0]?.text || '';
        }
      } catch (directErr) {
        console.warn(`Direct generate with ${mod} failed:`, directErr);
      }
    }
  }

  throw new Error(lastServerError || "Unable to reach the OpenRouter NVIDIA engine. Please verify your 3 OpenRouter API keys in environment or settings.");
}
