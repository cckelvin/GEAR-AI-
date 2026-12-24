export type Message = {
  id: string;
  role: 'user' | 'ai';
  text: string;
  type?: 'text' | 'step' | 'file';
  status?: 'loading' | 'generating' | 'done';
  code?: string;
  fileName?: string;
  groundingSources?: { title: string, uri: string }[];
  isError?: boolean;
  promptTokens?: number;
  completionTokens?: number;
  tokensUsed?: number;
  runtimeMs?: number;
  modelUsed?: string;
};

export type Space = {
  id: string;
  name: string;
  description?: string;
  updatedAt: string;
  deploymentUrl?: string;
  vercelProjectName?: string;
  customDomain?: string;
  status?: 'draft' | 'deployed';
  isPrivate?: boolean;
};

export type FileData = {
  name: string;
  content: string;
};

export type AIModel =
  | 'glm-5.3'
  | 'nemotron-3-ultra'
  | 'nemotron-3.5-super-vl'
  | 'intellect-4'
  | 'flint-1.1'
  | 'gemma-4-31b'
  | 'particle-1';

export interface AIModelConfig {
  id: AIModel;
  name: string;
  openrouterId: string;
  codename: string;
  badge: string;
  tagline: string;
  description: string;
  architecture: string;
  specialization: string;
  color: string;
  accentBg: string;
  accentBorder: string;
  strengths: string[];
  bestFor: string;
  supportsVision?: boolean;
}
