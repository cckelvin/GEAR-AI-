import { AIModelConfig } from '../types';

export const AI_MODELS: Record<'ionic' | 'iconic', AIModelConfig> = {
  ionic: {
    id: 'ionic',
    name: 'Ionic',
    codename: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    badge: 'NVIDIA • 3-KEY POOL',
    tagline: 'Deep Architecture & Scalable Web Engine',
    description: 'Powered by NVIDIA Nemotron 3 Ultra on OpenRouter with automatic 3-key failover redundancy. Engineered for complete multi-file website development, structural layout reasoning, semantic HTML5, modern CSS3 styling, and scalable client-side logic.',
    architecture: 'NVIDIA Nemotron 3 Ultra via OpenRouter 3-Key Auto Failover Pipeline',
    specialization: 'Full multi-file website scaffolding, semantic HTML5, modern CSS3 styling, JavaScript modules, and client-side JSON data architectures.',
    color: '#F59E0B',
    accentBg: 'rgba(245, 158, 11, 0.12)',
    accentBorder: 'rgba(245, 158, 11, 0.45)',
    strengths: [
      'Multi-file Website Scaffolding (HTML/CSS/JS/JSON)',
      'Triple-Key Auto Failover Redundancy',
      'Semantic HTML5 & Accessible Markup',
      'Modern CSS3 Layouts & Animations',
      'Modular JavaScript (ES Modules) Architecture'
    ],
    bestFor: 'Building complete website architectures, interactive web apps, responsive designs, and multi-file codebases.'
  },
  iconic: {
    id: 'iconic',
    name: 'Iconic',
    codename: 'nvidia/nemotron-3.5-lightning:free',
    badge: 'NVIDIA • HIGH VELOCITY',
    tagline: 'High-Velocity Code Synthesis & Instant Prototyping',
    description: 'Powered by NVIDIA Nemotron 3.5 Lightning on OpenRouter with 3-key sequential failover. Ultra-low latency code generation, surgical live refactoring, and instant preview rendering.',
    architecture: 'NVIDIA Nemotron 3.5 Lightning via OpenRouter 3-Key Failover Pipeline',
    specialization: 'High-speed code synthesis, live UI component iteration, surgical patch modification, and rapid website prototyping.',
    color: '#3B82F6',
    accentBg: 'rgba(59, 130, 246, 0.12)',
    accentBorder: 'rgba(59, 130, 246, 0.45)',
    strengths: [
      'Sub-Second Code Generation',
      'Sequential 3-Key Failover (Key 1 -> Key 2 -> Key 3)',
      'Real-Time Surgical Patch Refactoring',
      'Instant HTML, CSS, JS Prototyping',
      'Zero-Latency Code Iterations'
    ],
    bestFor: 'Rapid frontend iteration, instant website scaffolding, surgical code fixes, and real-time live previewing.'
  }
};
