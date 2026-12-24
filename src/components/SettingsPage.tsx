import React, { useState, useEffect } from 'react';
import { 
  Home, 
  Box, 
  Cpu, 
  Layers, 
  ShoppingCart, 
  Info, 
  Settings, 
  X, 
  Moon, 
  Sun, 
  Sparkles,
  Check,
  Code,
  Key,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Puzzle,
  Zap,
  Server,
  Globe,
  Palette,
  FileCode,
  Braces
} from 'lucide-react';
import { Space, AIModel } from '../types';
import { AI_MODELS } from '../data/extensions';
import { updateSupabaseCredentials } from '../lib/supabase';

interface SettingsPageProps {
  spaces: Space[];
  activeModel: AIModel;
  setActiveModel: (model: AIModel) => void;
  themeMode: 'dark' | 'light';
  setThemeMode: (theme: 'dark' | 'light') => void;
  currentPage: string;
  setCurrentPage: (page: any) => void;
  onClose: () => void;
}

export default function SettingsPage({
  spaces,
  activeModel,
  setActiveModel,
  themeMode,
  setThemeMode,
  currentPage,
  setCurrentPage,
  onClose,
}: SettingsPageProps) {
  // OpenRouter 3-Key Pool State
  const [openRouterKey1, setOpenRouterKey1] = useState(() => {
    return localStorage.getItem('gear_openrouter_key_1') || localStorage.getItem('gear_openrouter_key') || '';
  });
  const [openRouterKey2, setOpenRouterKey2] = useState(() => {
    return localStorage.getItem('gear_openrouter_key_2') || '';
  });
  const [openRouterKey3, setOpenRouterKey3] = useState(() => {
    return localStorage.getItem('gear_openrouter_key_3') || '';
  });

  const [showKey1, setShowKey1] = useState(false);
  const [showKey2, setShowKey2] = useState(false);
  const [showKey3, setShowKey3] = useState(false);
  const [openRouterNotice, setOpenRouterNotice] = useState<string | null>(null);
  const [testingKeyIndex, setTestingKeyIndex] = useState<number | null>(null);
  const [keyTestResults, setKeyTestResults] = useState<Record<number, { success: boolean; message: string }>>({});

  // Supabase Configuration State
  const [supabaseUrl, setSupabaseUrl] = useState(() => {
    return localStorage.getItem('gear_supabase_url') || (import.meta.env.VITE_SUPABASE_URL as string) || (import.meta.env.SUPABASE_URL as string) || '';
  });
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(() => {
    return localStorage.getItem('gear_supabase_key') || (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || (import.meta.env.SUPABASE_ANON_KEY as string) || '';
  });
  const [showSupabaseKey, setShowSupabaseKey] = useState(false);
  const [supabaseNotice, setSupabaseNotice] = useState<string | null>(null);
  const [isTestingSupabase, setIsTestingSupabase] = useState(false);
  const [supabaseTestResult, setSupabaseTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleSaveOpenRouterKeys = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (openRouterKey1.trim()) {
      localStorage.setItem('gear_openrouter_key_1', openRouterKey1.trim());
      localStorage.setItem('gear_openrouter_key', openRouterKey1.trim());
    } else {
      localStorage.removeItem('gear_openrouter_key_1');
      localStorage.removeItem('gear_openrouter_key');
    }

    if (openRouterKey2.trim()) {
      localStorage.setItem('gear_openrouter_key_2', openRouterKey2.trim());
    } else {
      localStorage.removeItem('gear_openrouter_key_2');
    }

    if (openRouterKey3.trim()) {
      localStorage.setItem('gear_openrouter_key_3', openRouterKey3.trim());
    } else {
      localStorage.removeItem('gear_openrouter_key_3');
    }

    setOpenRouterNotice("OpenRouter 3-key failover pool saved successfully!");
    setTimeout(() => setOpenRouterNotice(null), 3500);
  };

  const handleTestKey = async (index: number, keyVal: string) => {
    if (!keyVal.trim()) {
      setKeyTestResults(prev => ({
        ...prev,
        [index]: { success: false, message: "Please enter an API key first." }
      }));
      return;
    }

    setTestingKeyIndex(index);
    try {
      const res = await fetch('/api/secrets/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'openrouter', key: keyVal.trim() })
      });
      const data = await res.json();
      setKeyTestResults(prev => ({
        ...prev,
        [index]: { success: data.success, message: data.message || data.error || "Connection test completed." }
      }));
    } catch (err: any) {
      setKeyTestResults(prev => ({
        ...prev,
        [index]: { success: false, message: err?.message || "Failed to reach server test endpoint." }
      }));
    } finally {
      setTestingKeyIndex(null);
    }
  };

  const handleSaveSupabase = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    updateSupabaseCredentials(supabaseUrl.trim(), supabaseAnonKey.trim());
    setSupabaseNotice("Supabase credentials saved & client synchronized!");
    setTimeout(() => setSupabaseNotice(null), 3500);
  };

  const handleTestSupabase = async () => {
    if (!supabaseUrl.trim() || !supabaseAnonKey.trim()) {
      setSupabaseTestResult({
        success: false,
        message: "Please enter both Supabase Project URL and Public Anon Key."
      });
      return;
    }

    setIsTestingSupabase(true);
    try {
      const res = await fetch('/api/secrets/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'supabase',
          key: supabaseUrl.trim(),
          anonKey: supabaseAnonKey.trim()
        })
      });
      const data = await res.json();
      setSupabaseTestResult({
        success: data.success,
        message: data.message || data.error || "Supabase connection test finished."
      });
    } catch (err: any) {
      setSupabaseTestResult({
        success: false,
        message: err?.message || "Failed to test Supabase connection."
      });
    } finally {
      setIsTestingSupabase(false);
    }
  };

  const handleModelChange = (model: AIModel) => {
    setActiveModel(model);
    localStorage.setItem('gear_active_model', model);
  };

  const handleThemeChange = (theme: 'dark' | 'light') => {
    setThemeMode(theme);
    localStorage.setItem('gear_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  };

  return (
    <div className="w-full h-screen flex select-none font-sans overflow-hidden bg-black text-white">
      
      {/* Fixed Expanded Hamburger Sidebar on the Left */}
      <div className="w-72 h-full border-r flex flex-col p-6 shrink-0 bg-neutral-950 border-neutral-800">
        
        {/* Brand / Title Header */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-neutral-800">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-white text-black rounded flex items-center justify-center">
              <Code className="w-4 h-4" />
            </div>
            <span className="font-black text-xs tracking-tighter uppercase text-white">Gear Studio Map</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg transition-colors cursor-pointer hover:bg-neutral-900 text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Sidebar List */}
        <div className="flex-1 overflow-y-auto space-y-6 custom-scrollbar pr-1">
          <div className="space-y-1.5">
            <p className="text-[9px] font-black uppercase tracking-widest px-3 text-neutral-500">Main Navigation</p>
            
            <button 
              onClick={() => setCurrentPage('dashboard')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentPage === 'dashboard' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'}`}
            >
              <Home className="w-4 h-4" />
              <span>Home Page</span>
            </button>

            <button 
              onClick={() => setCurrentPage('projects')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentPage === 'projects' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'}`}
            >
              <div className="flex items-center gap-3">
                <Box className="w-4 h-4" />
                <span>My Projects</span>
              </div>
              <span className="text-[9px] px-2 py-0.5 rounded-full font-black bg-neutral-900 text-white border border-neutral-700">
                {spaces.length}
              </span>
            </button>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-neutral-800">
            <p className="text-[9px] font-black uppercase tracking-widest px-3 text-neutral-500">Product Sections</p>
            
            <button 
              onClick={() => setCurrentPage('features')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentPage === 'features' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'}`}
            >
              <Cpu className="w-4 h-4" />
              <span>Features</span>
            </button>

            <button 
              onClick={() => setCurrentPage('solutions')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentPage === 'solutions' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'}`}
            >
              <Layers className="w-4 h-4" />
              <span>Solutions</span>
            </button>

            <button 
              onClick={() => setCurrentPage('pricing')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentPage === 'pricing' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'}`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Pricing Plans</span>
            </button>

            <button 
              onClick={() => setCurrentPage('about')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentPage === 'about' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'}`}
            >
              <Info className="w-4 h-4" />
              <span>About Us</span>
            </button>

            <button 
              onClick={() => setCurrentPage('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentPage === 'settings' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'}`}
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Settings Display content Area */}
      <div className="flex-1 overflow-y-auto p-12 custom-scrollbar flex flex-col bg-black">
        <div className="max-w-xl w-full mx-auto space-y-10 text-left">
          
          {/* Header */}
          <div className="border-b border-neutral-800 pb-6">
            <h1 className="text-3xl font-black tracking-tighter text-white">System Settings</h1>
            <p className="text-xs mt-1.5 text-neutral-400">
              Customize your development server, switch active compilation models, and adjust styling preferences.
            </p>
          </div>

          {/* Section 1: Active Model */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  Active Full Project Builder Engine
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Choose between two high-capacity full project builders. Both are engineered to scaffold, write, and verify multi-file Vite, Python 3.11, and Node.js projects.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 mt-2">
              {/* Model 1: Ionic */}
              <div
                onClick={() => handleModelChange('ionic')}
                className={`p-5 rounded-2xl border transition-all cursor-pointer text-left relative ${
                  activeModel === 'ionic'
                    ? 'bg-neutral-900 border-amber-500 ring-1 ring-amber-500/40 shadow-lg shadow-amber-500/5'
                    : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1 px-2.5 bg-amber-950/80 border border-amber-600/50 rounded-full text-[9px] font-black text-amber-300 uppercase tracking-widest flex items-center gap-1.5">
                      <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
                      DEEP ARCHITECT
                    </span>
                    <span className="p-1 px-2 bg-neutral-800 border border-neutral-700 rounded-full text-[9px] font-mono text-neutral-300 uppercase tracking-wider">
                      High-Capacity Reasoning
                    </span>
                  </div>
                  {activeModel === 'ionic' ? (
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-bold font-mono">
                      <Check className="w-4 h-4 text-amber-400" />
                      <span>Active</span>
                    </div>
                  ) : (
                    <span className="text-[10px] font-mono text-neutral-500 hover:text-neutral-300">Click to Select</span>
                  )}
                </div>
                <h3 className="text-sm font-black tracking-tight text-white flex items-center gap-1.5">
                  Ionic — Deep Architecture Full Website Builder
                </h3>
                <p className="text-xs mt-1.5 text-neutral-300 leading-relaxed">
                  High-capacity reasoning engine engineered for complete multi-file website development across HTML5, CSS3, JavaScript, and JSON. Excels at complex UI architectures, interactive DOM manipulation, data modeling, and clean project structures.
                </p>
                <div className="mt-3 pt-3 border-t border-neutral-800 flex flex-wrap gap-1.5">
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800 text-amber-200">
                    • HTML5 & Semantic Web
                  </span>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800 text-amber-200">
                    • CSS3 & Responsive Layouts
                  </span>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800 text-amber-200">
                    • Modern JavaScript (ESM) & JSON
                  </span>
                </div>
              </div>

              {/* Model 2: Iconic */}
              <div
                onClick={() => handleModelChange('iconic')}
                className={`p-5 rounded-2xl border transition-all cursor-pointer text-left relative ${
                  activeModel === 'iconic'
                    ? 'bg-neutral-900 border-blue-500 ring-1 ring-blue-500/40 shadow-lg shadow-blue-500/5'
                    : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1 px-2.5 bg-blue-950/80 border border-blue-600/50 rounded-full text-[9px] font-black text-blue-300 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                      SPEED ENGINE
                    </span>
                    <span className="p-1 px-2 bg-neutral-800 border border-neutral-700 rounded-full text-[9px] font-mono text-neutral-300 uppercase tracking-wider">
                      Speculative Speed
                    </span>
                  </div>
                  {activeModel === 'iconic' ? (
                    <div className="flex items-center gap-1 text-blue-400 text-xs font-bold font-mono">
                      <Check className="w-4 h-4 text-blue-400" />
                      <span>Active</span>
                    </div>
                  ) : (
                    <span className="text-[10px] font-mono text-neutral-500 hover:text-neutral-300">Click to Select</span>
                  )}
                </div>
                <h3 className="text-sm font-black tracking-tight text-white flex items-center gap-1.5">
                  Iconic — Compound Speed Website Builder
                </h3>
                <p className="text-xs mt-1.5 text-neutral-300 leading-relaxed">
                  Ultra-low latency compound AI engine with speculative inference and specialized sub-agents. Delivers sub-second multi-token file generation, instant surgical patching, and live preview updates.
                </p>
                <div className="mt-3 pt-3 border-t border-neutral-800 flex flex-wrap gap-1.5">
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800 text-blue-200">
                    • Instant HTML/CSS/JS Scaffolding
                  </span>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800 text-blue-200">
                    • Real-Time Surgical Patching
                  </span>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800 text-blue-200">
                    • Live Website Preview
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Standard Web Architecture */}
          <div className="space-y-4 pt-2 border-t border-neutral-800">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-blue-400" />
                  Standard Web Architecture & Engine
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Gear Studio builds standard, lightweight websites using native browser technologies without heavy bundlers or build steps.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 mt-2">
              <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
                <div className="flex items-center gap-2 mb-1">
                  <Globe className="w-4 h-4 text-orange-400" />
                  <span className="text-xs font-bold text-white">HTML5</span>
                </div>
                <p className="text-[10px] text-neutral-400">Semantic markup (index.html)</p>
                <span className="mt-2 inline-block text-[9px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                  ● Native Standard
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
                <div className="flex items-center gap-2 mb-1">
                  <Palette className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-bold text-white">CSS3</span>
                </div>
                <p className="text-[10px] text-neutral-400">Custom styling & animations</p>
                <span className="mt-2 inline-block text-[9px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                  ● Native Standard
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
                <div className="flex items-center gap-2 mb-1">
                  <FileCode className="w-4 h-4 text-yellow-400" />
                  <span className="text-xs font-bold text-white">JavaScript</span>
                </div>
                <p className="text-[10px] text-neutral-400">ES Modules & DOM logic (main.js)</p>
                <span className="mt-2 inline-block text-[9px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                  ● Native Standard
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
                <div className="flex items-center gap-2 mb-1">
                  <Braces className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-white">JSON Data</span>
                </div>
                <p className="text-[10px] text-neutral-400">Local data & configs (.json)</p>
                <span className="mt-2 inline-block text-[9px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                  ● Native Standard
                </span>
              </div>
            </div>
          </div>

          {/* Section: OpenRouter 3-Key Failover Pool */}
          <div className="space-y-4 pt-2 border-t border-neutral-800">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
                  <Key className="w-3.5 h-3.5 text-blue-400" />
                  OpenRouter 3-Key NVIDIA Failover Engine
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Configure up to three OpenRouter API keys to power NVIDIA Nemotron models. If Key 1 runs out of credits or hits rate limits, Key 2 takes over immediately, followed by Key 3.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-blue-400 bg-blue-950/60 px-2.5 py-1 rounded-full border border-blue-800/80">
                <Zap className="w-3 h-3 text-blue-400 fill-blue-400" />
                <span>NVIDIA • 3-Key Pool</span>
              </div>
            </div>

            {openRouterNotice && (
              <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{openRouterNotice}</span>
              </div>
            )}

            <div className="p-5 rounded-2xl bg-[#141414] border border-[#262626] space-y-4">
              {/* Key 1 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/40 text-[9px] flex items-center justify-center font-mono">1</span>
                    <span>Primary OpenRouter Key (Key 1)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleTestKey(1, openRouterKey1)}
                    disabled={testingKeyIndex === 1 || !openRouterKey1.trim()}
                    className="text-[10px] font-mono text-neutral-300 hover:text-white px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 hover:border-neutral-500 cursor-pointer disabled:opacity-40"
                  >
                    {testingKeyIndex === 1 ? 'Testing...' : 'Test Key 1'}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showKey1 ? 'text' : 'password'}
                    value={openRouterKey1}
                    onChange={(e) => setOpenRouterKey1(e.target.value)}
                    placeholder="sk-or-v1-..."
                    className="w-full bg-neutral-950 border border-neutral-800 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-600 font-mono pr-10 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey1(!showKey1)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 cursor-pointer"
                  >
                    {showKey1 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {keyTestResults[1] && (
                  <p className={`text-[10px] font-mono ${keyTestResults[1].success ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {keyTestResults[1].success ? '✓ ' : '⚠ '}{keyTestResults[1].message}
                  </p>
                )}
              </div>

              {/* Key 2 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[9px] flex items-center justify-center font-mono">2</span>
                    <span>Secondary Failover Key (Key 2)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleTestKey(2, openRouterKey2)}
                    disabled={testingKeyIndex === 2 || !openRouterKey2.trim()}
                    className="text-[10px] font-mono text-neutral-300 hover:text-white px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 hover:border-neutral-500 cursor-pointer disabled:opacity-40"
                  >
                    {testingKeyIndex === 2 ? 'Testing...' : 'Test Key 2'}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showKey2 ? 'text' : 'password'}
                    value={openRouterKey2}
                    onChange={(e) => setOpenRouterKey2(e.target.value)}
                    placeholder="sk-or-v1-..."
                    className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-600 font-mono pr-10 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey2(!showKey2)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 cursor-pointer"
                  >
                    {showKey2 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {keyTestResults[2] && (
                  <p className={`text-[10px] font-mono ${keyTestResults[2].success ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {keyTestResults[2].success ? '✓ ' : '⚠ '}{keyTestResults[2].message}
                  </p>
                )}
              </div>

              {/* Key 3 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/40 text-[9px] flex items-center justify-center font-mono">3</span>
                    <span>Tertiary Failover Key (Key 3)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleTestKey(3, openRouterKey3)}
                    disabled={testingKeyIndex === 3 || !openRouterKey3.trim()}
                    className="text-[10px] font-mono text-neutral-300 hover:text-white px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 hover:border-neutral-500 cursor-pointer disabled:opacity-40"
                  >
                    {testingKeyIndex === 3 ? 'Testing...' : 'Test Key 3'}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showKey3 ? 'text' : 'password'}
                    value={openRouterKey3}
                    onChange={(e) => setOpenRouterKey3(e.target.value)}
                    placeholder="sk-or-v1-..."
                    className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-600 font-mono pr-10 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey3(!showKey3)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 cursor-pointer"
                  >
                    {showKey3 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {keyTestResults[3] && (
                  <p className={`text-[10px] font-mono ${keyTestResults[3].success ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {keyTestResults[3].success ? '✓ ' : '⚠ '}{keyTestResults[3].message}
                  </p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-[10px] text-neutral-400 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-neutral-500" />
                  Keys are securely used for AI generation & live code streaming.
                </span>
                <button
                  type="button"
                  onClick={() => handleSaveOpenRouterKeys()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save 3-Key Pool
                </button>
              </div>
            </div>
          </div>

          {/* Section: Supabase Database & Auth */}
          <div className="space-y-4 pt-2 border-t border-neutral-800">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  Supabase Database & Authentication
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Connect your Supabase project to persist spaces, files, message history, and user authentication across sessions.
                </p>
              </div>
              <div className={`flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-full border ${
                supabaseUrl && supabaseAnonKey
                  ? 'text-emerald-400 bg-emerald-950/60 border-emerald-800/80'
                  : 'text-neutral-400 bg-neutral-900 border-neutral-800'
              }`}>
                <CheckCircle2 className="w-3 h-3" />
                <span>{supabaseUrl && supabaseAnonKey ? 'Configured' : 'Offline Mode'}</span>
              </div>
            </div>

            {supabaseNotice && (
              <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{supabaseNotice}</span>
              </div>
            )}

            <div className="p-5 rounded-2xl bg-[#141414] border border-[#262626] space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-white">
                  Supabase Project URL
                </label>
                <input
                  type="text"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  placeholder="https://xyzcompany.supabase.co"
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-600 font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-white">
                  Supabase Public Anon Key
                </label>
                <div className="relative">
                  <input
                    type={showSupabaseKey ? 'text' : 'password'}
                    value={supabaseAnonKey}
                    onChange={(e) => setSupabaseAnonKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-600 font-mono pr-10 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSupabaseKey(!showSupabaseKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 cursor-pointer"
                  >
                    {showSupabaseKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {supabaseTestResult && (
                <div className={`p-3 rounded-xl border text-xs font-mono flex items-center gap-2 ${
                  supabaseTestResult.success
                    ? 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300'
                    : 'bg-amber-950/60 border-amber-800/80 text-amber-300'
                }`}>
                  {supabaseTestResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" /> : <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />}
                  <span>{supabaseTestResult.message}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleTestSupabase}
                  disabled={isTestingSupabase || !supabaseUrl.trim() || !supabaseAnonKey.trim()}
                  className="px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-700 hover:border-neutral-500 text-xs font-mono text-neutral-200 transition-all cursor-pointer disabled:opacity-40"
                >
                  {isTestingSupabase ? 'Testing Connection...' : 'Test Supabase Connection'}
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveSupabase()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save & Connect Supabase
                </button>
              </div>
            </div>
          </div>

          {/* Section 2: Theme Setup */}
          <div className="space-y-4">
            <h2 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
              <Moon className="w-3.5 h-3.5 text-white" />
              Theme Configuration
            </h2>
            <p className="text-xs text-neutral-400">
              Establish the visual appearance of the workspace. Defaulting to strict monochrome high contrast.
            </p>

            <div className="grid grid-cols-2 gap-4 mt-2">
              {/* Dark Theme */}
              <button
                onClick={() => handleThemeChange('dark')}
                className={`p-5 rounded-2xl border text-left transition-all flex items-center gap-4 cursor-pointer ${
                  themeMode === 'dark'
                    ? 'bg-neutral-900 border-white ring-1 ring-white/30'
                    : 'bg-neutral-950 border-neutral-800 hover:bg-neutral-900'
                }`}
              >
                <div className="p-3 rounded-xl bg-neutral-800 text-white">
                  <Moon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">Monochrome Dark</h3>
                  <p className="text-[10px] text-neutral-400 mt-0.5">High contrast dark canvas.</p>
                </div>
              </button>

              {/* Light Theme */}
              <button
                onClick={() => handleThemeChange('light')}
                className={`p-5 rounded-2xl border text-left transition-all flex items-center gap-4 cursor-pointer ${
                  themeMode === 'light'
                    ? 'bg-neutral-900 border-white ring-1 ring-white/30'
                    : 'bg-neutral-950 border-neutral-800 hover:bg-neutral-900'
                }`}
              >
                <div className="p-3 rounded-xl bg-neutral-800 text-white">
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">Monochrome Light</h3>
                  <p className="text-[10px] text-neutral-400 mt-0.5">High contrast light canvas.</p>
                </div>
              </button>
            </div>
          </div>

          {/* Action Back Button */}
          <div className="pt-6">
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer text-center bg-white text-black hover:bg-neutral-200"
            >
              Apply and Go Back to Workspace
            </button>
          </div>

        </div>
      </div>

    </div>
  );
}
