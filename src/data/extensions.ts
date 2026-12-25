import { AIModel, AIModelConfig } from '../types';

export const DEFAULT_AI_MODEL: AIModel = 'subq-savant-1.5';

export const AI_MODEL_LIST: AIModelConfig[] = [
  // Felo API Model
  {
    id: 'subq-savant-1.5',
    name: 'SubQ Savant 1.5',
    provider: 'felo',
    openrouterId: 'subq-savant-1.5',
    codename: 'subq-savant-1.5',
    badge: 'FELO • 4M',
    tagline: 'Ultra-long context reasoning & coding',
    description: 'SubQ Savant 1.5 powered by your Felo API key. Ultra-long context reasoning model designed for large codebases and deep multi-file engineering.',
    architecture: 'SubQ Savant 1.5 (Felo API)',
    specialization: 'Long-context reasoning and coding',
    color: '#FACC15',
    accentBg: 'rgba(250, 204, 21, 0.14)',
    accentBorder: 'rgba(250, 204, 21, 0.45)',
    strengths: ['~4M token context window', 'Deep architectural reasoning', 'Multi-file code editing'],
    bestFor: 'Full-codebase coding and complex reasoning'
  },

  // Gemini 2.5 - 3.5 Models
  {
    id: 'gemini-3.5-flash',
    name: 'Gemini 3.5 Flash',
    provider: 'gemini',
    openrouterId: 'gemini-3.5-flash',
    codename: 'gemini-3.5-flash',
    badge: 'GEMINI 3.5',
    tagline: 'Fast coding, vision, reasoning',
    description: 'Google Gemini 3.5 Flash. Fast, versatile coding and reasoning with screenshot and image support.',
    architecture: 'Google Gemini 3.5 Flash',
    specialization: 'Fast coding and reasoning',
    color: '#38BDF8',
    accentBg: 'rgba(56, 189, 248, 0.14)',
    accentBorder: 'rgba(56, 189, 248, 0.45)',
    strengths: ['Fast multi-file coding', 'Screenshot analysis', 'Balanced reasoning'],
    bestFor: 'Everyday coding and multimodal tasks',
    supportsVision: true
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash Lite',
    provider: 'gemini',
    openrouterId: 'gemini-3.5-flash-lite',
    codename: 'gemini-3.5-flash-lite',
    badge: 'GEMINI 3.5',
    tagline: 'Ultra-fast lightweight edits',
    description: 'Google Gemini 3.5 Flash Lite. Built for instant responses, quick edits, and low-latency Q&A.',
    architecture: 'Google Gemini 3.5 Flash Lite',
    specialization: 'Ultra-fast lightweight edits',
    color: '#22D3EE',
    accentBg: 'rgba(34, 211, 238, 0.14)',
    accentBorder: 'rgba(34, 211, 238, 0.45)',
    strengths: ['Very low latency', 'Quick code tweaks', 'Image understanding'],
    bestFor: 'Quick edits and fast iteration',
    supportsVision: true
  },
  {
    id: 'gemini-3.1-pro',
    name: 'Gemini 3.1 Pro',
    provider: 'gemini',
    openrouterId: 'gemini-3.1-pro-preview',
    codename: 'gemini-3.1-pro-preview',
    badge: 'GEMINI 3.1',
    tagline: 'Complex architecture and debugging',
    description: 'Google Gemini 3.1 Pro. High-capability model for deep architecture design, tricky bugs, and large codebases.',
    architecture: 'Google Gemini 3.1 Pro',
    specialization: 'Complex architecture and debugging',
    color: '#818CF8',
    accentBg: 'rgba(129, 140, 248, 0.14)',
    accentBorder: 'rgba(129, 140, 248, 0.45)',
    strengths: ['Deep reasoning', 'Complex refactoring', 'Visual design-to-code'],
    bestFor: 'Hard bugs and full-stack architecture',
    supportsVision: true
  },
  {
    id: 'gemini-3-flash',
    name: 'Gemini 3 Flash',
    provider: 'gemini',
    openrouterId: 'gemini-3-flash-preview',
    codename: 'gemini-3-flash-preview',
    badge: 'GEMINI 3',
    tagline: 'Balanced speed and code quality',
    description: 'Google Gemini 3 Flash. Smooth balance of generation speed, instruction following, and UI coding.',
    architecture: 'Google Gemini 3 Flash',
    specialization: 'Balanced speed and code quality',
    color: '#60A5FA',
    accentBg: 'rgba(96, 165, 250, 0.14)',
    accentBorder: 'rgba(96, 165, 250, 0.45)',
    strengths: ['Responsive streaming', 'Clean UI output', 'Multimodal input'],
    bestFor: 'Balanced speed and quality',
    supportsVision: true
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'gemini',
    openrouterId: 'gemini-2.5-pro',
    codename: 'gemini-2.5-pro',
    badge: 'GEMINI 2.5',
    tagline: 'Careful planning and reasoning',
    description: 'Google Gemini 2.5 Pro. Proven reasoning model for structured planning, logic, and multi-file edits.',
    architecture: 'Google Gemini 2.5 Pro',
    specialization: 'Careful planning and reasoning',
    color: '#A78BFA',
    accentBg: 'rgba(167, 139, 250, 0.14)',
    accentBorder: 'rgba(167, 139, 250, 0.45)',
    strengths: ['Thorough planning', 'Accurate logic', 'Screenshot reading'],
    bestFor: 'Careful planning and complex code',
    supportsVision: true
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'gemini',
    openrouterId: 'gemini-2.5-flash',
    codename: 'gemini-2.5-flash',
    badge: 'GEMINI 2.5',
    tagline: 'Reliable fast coding',
    description: 'Google Gemini 2.5 Flash. Fast, dependable model for building web apps and iterating rapidly.',
    architecture: 'Google Gemini 2.5 Flash',
    specialization: 'Reliable fast coding',
    color: '#34D399',
    accentBg: 'rgba(52, 211, 153, 0.14)',
    accentBorder: 'rgba(52, 211, 153, 0.45)',
    strengths: ['Fast turnaround', 'Reliable code', 'Vision support'],
    bestFor: 'Fast everyday development',
    supportsVision: true
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash Lite',
    provider: 'gemini',
    openrouterId: 'gemini-2.5-flash-lite',
    codename: 'gemini-2.5-flash-lite',
    badge: 'GEMINI 2.5',
    tagline: 'Lightweight quick answers',
    description: 'Google Gemini 2.5 Flash Lite. Speedy, lightweight model for simple edits, styling tweaks, and questions.',
    architecture: 'Google Gemini 2.5 Flash Lite',
    specialization: 'Lightweight quick answers',
    color: '#2DD4BF',
    accentBg: 'rgba(45, 212, 191, 0.14)',
    accentBorder: 'rgba(45, 212, 191, 0.45)',
    strengths: ['Instant answers', 'Minimal latency', 'Simple UI edits'],
    bestFor: 'Quick tweaks and explanations',
    supportsVision: true
  },

  // Groq GPT-OSS Models
  {
    id: 'gpt-oss-120b',
    name: 'GPT-OSS 120B',
    provider: 'groq',
    openrouterId: 'openai/gpt-oss-120b',
    codename: 'openai/gpt-oss-120b',
    badge: 'GROQ • 120B',
    tagline: 'High-speed reasoning and coding',
    description: 'OpenAI GPT-OSS 120B running on Groq. Fast Mixture-of-Experts reasoning model built for complex coding and agents.',
    architecture: 'OpenAI GPT-OSS 120B (Groq)',
    specialization: 'High-speed reasoning and coding',
    color: '#F97316',
    accentBg: 'rgba(249, 115, 22, 0.14)',
    accentBorder: 'rgba(249, 115, 22, 0.45)',
    strengths: ['~500 tok/s speed', 'Strong reasoning', '131K context window'],
    bestFor: 'Fast complex coding and reasoning'
  },
  {
    id: 'gpt-oss-20b',
    name: 'GPT-OSS 20B',
    provider: 'groq',
    openrouterId: 'openai/gpt-oss-20b',
    codename: 'openai/gpt-oss-20b',
    badge: 'GROQ • 20B',
    tagline: 'Blazing-fast coding and agents',
    description: 'OpenAI GPT-OSS 20B running on Groq. Ultra-low-latency model for rapid prototyping, tool workflows, and quick edits.',
    architecture: 'OpenAI GPT-OSS 20B (Groq)',
    specialization: 'Blazing-fast coding and agents',
    color: '#FB923C',
    accentBg: 'rgba(251, 146, 60, 0.14)',
    accentBorder: 'rgba(251, 146, 60, 0.45)',
    strengths: ['~1,000 tok/s speed', 'Agentic tasks', '131K context window'],
    bestFor: 'Ultra-fast prototyping and edits'
  },

  // Additional Free Models
  {
    id: 'glm-5.3',
    name: 'GLM 5.3 Free',
    provider: 'openrouter',
    openrouterId: 'z-ai/glm-5.3:free',
    codename: 'z-ai/glm-5.3:free',
    badge: 'FREE',
    tagline: 'Coding, reasoning, agents',
    description: 'Z.ai GLM 5.3 Free. Balanced for multi-file coding, step-by-step reasoning, and agent workflows.',
    architecture: 'Z.ai GLM 5.3 Free',
    specialization: 'Coding, reasoning, agents',
    color: '#3B82F6',
    accentBg: 'rgba(59, 130, 246, 0.14)',
    accentBorder: 'rgba(59, 130, 246, 0.45)',
    strengths: ['Full-stack code generation', 'Strong reasoning', 'Agentic multi-step edits'],
    bestFor: 'Coding, reasoning, agents'
  },
  {
    id: 'nemotron-3-ultra',
    name: 'Nemotron 3 Ultra',
    provider: 'openrouter',
    openrouterId: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    codename: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    badge: 'FREE • NVIDIA',
    tagline: 'Complex reasoning and planning',
    description: 'NVIDIA Nemotron 3 Ultra 550B. Built for deep architectural reasoning, planning, and intricate multi-file projects.',
    architecture: 'NVIDIA Nemotron 3 Ultra (550B A55B)',
    specialization: 'Complex reasoning and planning',
    color: '#F59E0B',
    accentBg: 'rgba(245, 158, 11, 0.14)',
    accentBorder: 'rgba(245, 158, 11, 0.45)',
    strengths: ['Deep architecture planning', 'Complex logic & debugging', 'Large codebase reasoning'],
    bestFor: 'Complex reasoning and planning'
  },
  {
    id: 'nemotron-3.5-super-vl',
    name: 'Nemotron 3.5 Super VL',
    provider: 'openrouter',
    openrouterId: 'nvidia/nemotron-3.5-super-vl:free',
    codename: 'nvidia/nemotron-3.5-super-vl:free',
    badge: 'FREE • VISION',
    tagline: 'Coding, images, screenshots',
    description: 'NVIDIA Nemotron 3.5 Super VL multimodal model. Ideal when attaching screenshots, UI mockups, or diagrams to turn into code.',
    architecture: 'NVIDIA Nemotron 3.5 Super VL',
    specialization: 'Coding, images, screenshots',
    color: '#10B981',
    accentBg: 'rgba(16, 185, 129, 0.14)',
    accentBorder: 'rgba(16, 185, 129, 0.45)',
    strengths: ['Screenshot-to-code', 'Visual layout analysis', 'Multimodal coding'],
    bestFor: 'Coding, images, screenshots',
    supportsVision: true
  },
  {
    id: 'intellect-4',
    name: 'INTELLECT-4',
    provider: 'openrouter',
    openrouterId: 'prime-intellect/intellect-4:free',
    codename: 'prime-intellect/intellect-4:free',
    badge: 'FREE • AGENTIC',
    tagline: 'Long-running agentic tasks',
    description: 'Prime Intellect INTELLECT-4. Designed for sustained, multi-step autonomous engineering and planning tasks.',
    architecture: 'Prime Intellect INTELLECT-4',
    specialization: 'Long-running agentic tasks',
    color: '#A855F7',
    accentBg: 'rgba(168, 85, 247, 0.14)',
    accentBorder: 'rgba(168, 85, 247, 0.45)',
    strengths: ['Multi-step task execution', 'Autonomous problem solving', 'Complex refactors'],
    bestFor: 'Long-running agentic tasks'
  },
  {
    id: 'flint-1.1',
    name: 'Flint 1.1',
    provider: 'openrouter',
    openrouterId: 'recursive/flint-v1.1:free',
    codename: 'recursive/flint-v1.1:free',
    badge: 'FREE • CODING',
    tagline: 'Software development',
    description: 'Recursive Flint 1.1. Focused on clean, idiomatic software development, bug fixing, and modular architecture.',
    architecture: 'Recursive Flint 1.1',
    specialization: 'Software development',
    color: '#F43F5E',
    accentBg: 'rgba(244, 63, 94, 0.14)',
    accentBorder: 'rgba(244, 63, 94, 0.45)',
    strengths: ['Clean modular code', 'Fast feature iteration', 'Practical engineering'],
    bestFor: 'Software development'
  },
  {
    id: 'gemma-4-31b',
    name: 'Gemma 4 31B',
    provider: 'openrouter',
    openrouterId: 'google/gemma-4-31b-it:free',
    codename: 'google/gemma-4-31b-it:free',
    badge: 'FREE • GOOGLE',
    tagline: 'General intelligence and coding',
    description: 'Google Gemma 4 31B IT. Well-rounded general intelligence, clear explanations, and reliable code generation.',
    architecture: 'Google Gemma 4 31B IT',
    specialization: 'General intelligence and coding',
    color: '#06B6D4',
    accentBg: 'rgba(6, 182, 212, 0.14)',
    accentBorder: 'rgba(6, 182, 212, 0.45)',
    strengths: ['General intelligence', 'Clear code explanations', 'Solid web development'],
    bestFor: 'General intelligence and coding'
  },
  {
    id: 'particle-1',
    name: 'Particle-1',
    provider: 'openrouter',
    openrouterId: 'particle-ai/particle-1:free',
    codename: 'particle-ai/particle-1:free',
    badge: 'FREE • AUTOMATION',
    tagline: 'Coding agents and automation',
    description: 'Particle AI Particle-1. Tailored for coding agents, workflow automation, and rapid script/app building.',
    architecture: 'Particle AI Particle-1',
    specialization: 'Coding agents and automation',
    color: '#EC4899',
    accentBg: 'rgba(236, 72, 153, 0.14)',
    accentBorder: 'rgba(236, 72, 153, 0.45)',
    strengths: ['Coding agents', 'Automation workflows', 'Tool-oriented code'],
    bestFor: 'Coding agents and automation'
  }
];

export const AI_MODELS: Record<AIModel, AIModelConfig> = AI_MODEL_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AIModel, AIModelConfig>
);

export function resolveAIModelId(raw: string | null | undefined): AIModel {
  if (!raw) return DEFAULT_AI_MODEL;
  if (raw in AI_MODELS) return raw as AIModel;
  // Legacy aliases from earlier versions
  if (raw === 'ionic') return 'nemotron-3-ultra';
  if (raw === 'iconic') return 'glm-5.3';
  if (raw === 'subq-savant' || raw === 'subq-savant-latest') return 'subq-savant-1.5';
  if (raw === 'gpt-oss-90b' || raw === 'openai/gpt-oss-90b') return 'gpt-oss-120b';
  const matchByOpenRouterId = AI_MODEL_LIST.find(m => m.openrouterId === raw);
  return matchByOpenRouterId ? matchByOpenRouterId.id : DEFAULT_AI_MODEL;
}
