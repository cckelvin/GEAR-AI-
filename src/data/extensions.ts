import { AIModel, AIModelConfig } from '../types';

export const DEFAULT_AI_MODEL: AIModel = 'glm-5.3';

export const AI_MODEL_LIST: AIModelConfig[] = [
  {
    id: 'glm-5.3',
    name: 'GLM 5.3 Free',
    openrouterId: 'z-ai/glm-5.3:free',
    codename: 'z-ai/glm-5.3:free',
    badge: 'FREE • OPENROUTER',
    tagline: 'Coding, reasoning, agents',
    description: 'Z.ai GLM 5.3 Free via OpenRouter 3-key failover pool. Balanced for multi-file coding, step-by-step reasoning, and agent workflows.',
    architecture: 'Z.ai GLM 5.3 Free via OpenRouter',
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
    openrouterId: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    codename: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    badge: 'FREE • NVIDIA',
    tagline: 'Complex reasoning and planning',
    description: 'NVIDIA Nemotron 3 Ultra 550B via OpenRouter. Built for deep architectural reasoning, planning, and intricate multi-file projects.',
    architecture: 'NVIDIA Nemotron 3 Ultra (550B A55B) via OpenRouter',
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
    openrouterId: 'nvidia/nemotron-3.5-super-vl:free',
    codename: 'nvidia/nemotron-3.5-super-vl:free',
    badge: 'FREE • VISION',
    tagline: 'Coding, images, screenshots',
    description: 'NVIDIA Nemotron 3.5 Super VL multimodal model via OpenRouter. Ideal when attaching screenshots, UI mockups, or diagrams to turn into code.',
    architecture: 'NVIDIA Nemotron 3.5 Super VL via OpenRouter',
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
    openrouterId: 'prime-intellect/intellect-4:free',
    codename: 'prime-intellect/intellect-4:free',
    badge: 'FREE • AGENTIC',
    tagline: 'Long-running agentic tasks',
    description: 'Prime Intellect INTELLECT-4 via OpenRouter. Designed for sustained, multi-step autonomous engineering and planning tasks.',
    architecture: 'Prime Intellect INTELLECT-4 via OpenRouter',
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
    openrouterId: 'recursive/flint-v1.1:free',
    codename: 'recursive/flint-v1.1:free',
    badge: 'FREE • CODING',
    tagline: 'Software development',
    description: 'Recursive Flint 1.1 via OpenRouter. Focused on clean, idiomatic software development, bug fixing, and modular architecture.',
    architecture: 'Recursive Flint 1.1 via OpenRouter',
    specialization: 'Software development',
    color: '#F97316',
    accentBg: 'rgba(249, 115, 22, 0.14)',
    accentBorder: 'rgba(249, 115, 22, 0.45)',
    strengths: ['Clean modular code', 'Fast feature iteration', 'Practical engineering'],
    bestFor: 'Software development'
  },
  {
    id: 'gemma-4-31b',
    name: 'Gemma 4 31B',
    openrouterId: 'google/gemma-4-31b-it:free',
    codename: 'google/gemma-4-31b-it:free',
    badge: 'FREE • GOOGLE',
    tagline: 'General intelligence and coding',
    description: 'Google Gemma 4 31B IT via OpenRouter. Well-rounded general intelligence, clear explanations, and reliable code generation.',
    architecture: 'Google Gemma 4 31B IT via OpenRouter',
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
    openrouterId: 'particle-ai/particle-1:free',
    codename: 'particle-ai/particle-1:free',
    badge: 'FREE • AUTOMATION',
    tagline: 'Coding agents and automation',
    description: 'Particle AI Particle-1 via OpenRouter. Tailored for coding agents, workflow automation, and rapid script/app building.',
    architecture: 'Particle AI Particle-1 via OpenRouter',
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
  const matchByOpenRouterId = AI_MODEL_LIST.find(m => m.openrouterId === raw);
  return matchByOpenRouterId ? matchByOpenRouterId.id : DEFAULT_AI_MODEL;
}
