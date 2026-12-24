/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Hammer, 
  Play, 
  MoreVertical, 
  Settings, 
  Lightbulb, 
  ChevronRight, 
  ArrowUp,
  Circle,
  Puzzle,
  Layout,
  Code,
  FileCode,
  Loader2,
  ArrowLeft,
  Download,
  History,
  ToggleRight,
  ToggleLeft,
  Globe,
  ShoppingCart,
  Check,
  ExternalLink,
  Trash2,
  Image as ImageIcon,
  X,
  Square,
  Send,
  MessageSquare,
  ChevronLeft,
  Maximize2,
  Minimize2,
  Terminal,
  Bug,
  Eye,
  Menu,
  Home,
  Mic,
  RotateCcw,
  RefreshCw,
  Zap,
  Search,
  Box,
  Cpu,
  Layers,
  Scan,
  FilePlus,
  Share2,
  Library,
  Puzzle as PluginIcon,
  Cpu as BuiltInIcon,
  CheckCircle2,
  User,
  Phone,
  Lock,
  Mail,
  AlertCircle,
  Sparkles,
  Brain,
  Info,
  Heart,
  Sliders,
  Key,
  HelpCircle,
  Upload,
  Users,
  ArrowRight,
  Paintbrush,
  Palette,
  Braces,
  Smartphone,
  Tablet,
  Monitor,
  Tv,
  RotateCw,
  ChevronDown,
  ChevronUp,
  Clock,
  GitBranch,
  Github,
  Server
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JSZip from 'jszip';
import Markdown from 'react-markdown';
import { generateCodeResponse, generateCodeResponseStream, applySurgicalPatch } from './services/gemini';
import { supabase, getIsSupabaseConfigured } from './lib/supabase';
import { Message, Space, FileData, AIModel } from './types';
import { AI_MODELS } from './data/extensions';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import IntegrationsPage from './components/IntegrationsPage';
import Dashboard from './components/Dashboard';
import ProjectsPage from './components/ProjectsPage';
import FeaturesPage from './components/FeaturesPage';
import SolutionsPage from './components/SolutionsPage';
import PricingPage from './components/PricingPage';
import AboutUsPage from './components/AboutUsPage';
import EnvironmentVariablesPage from './components/EnvironmentVariablesPage';
import SettingsPage from './components/SettingsPage';
import OverviewPage from './components/OverviewPage';
import TeamsPage from './components/TeamsPage';
import MarketPage from './components/MarketPage';
import AccountPage from './components/AccountPage';
import AiMessageItem from './components/AiMessageItem';
import PhysicalBrushEditor, { InspectedElementData } from './components/PhysicalBrushEditor';
import GitHubPushModal from './components/GitHubPushModal';
import { InstallPopupNotification } from './components/InstallPopupNotification';
import { LinkedRepoInfo } from './services/github';

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback to a UUID-like string if randomUUID is not available
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<string>('landing');
  const [viewSpace, setViewSpace] = useState<{ space: Space, files: FileData[] } | null>(null);
  const [viewCombinedCode, setViewCombinedCode] = useState('');
  const [isViewLoading, setIsViewLoading] = useState(false);
  const [authStep, setAuthStep] = useState<'signup' | 'otp' | 'login'>('signup');
  const [session, setSession] = useState<any>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authOtp, setAuthOtp] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState<boolean>(() => getIsSupabaseConfigured());
  const isSupabaseConfigured = supabaseConfigured;

  useEffect(() => {
    const handleConfigChange = (e: any) => {
      setSupabaseConfigured(Boolean(e.detail?.isConfigured ?? getIsSupabaseConfigured()));
    };
    window.addEventListener('gear-supabase-configured-change', handleConfigChange);
    return () => window.removeEventListener('gear-supabase-configured-change', handleConfigChange);
  }, []);
  const [showShelf, setShowShelf] = useState(false);
  const [connectedIntegrations, setConnectedIntegrations] = useState<string[]>([]);
  const [integrationsTab, setIntegrationsTab] = useState<'builtin' | 'plugins'>('builtin');
  const [configuringIntegration, setConfiguringIntegration] = useState<string | null>(null);
  const [integrationFields, setIntegrationFields] = useState<Record<string, string>>({});
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLeftMenuOpen, setIsLeftMenuOpen] = useState(false);
  const [learningMode, setLearningMode] = useState(false);
  const [activeModel, setActiveModel] = useState<AIModel>(() => {
    return (localStorage.getItem('gear_active_model') as AIModel) || 'iconic';
  });
  const [diagnosticStatus, setDiagnosticStatus] = useState<string | null>(null);

  // Standard web terminal & console state
  const [terminalTab, setTerminalTab] = useState<'terminal' | 'console'>('terminal');
  const [terminalCommand, setTerminalCommand] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<Array<{ command: string; output: string; time: string }>>([
    {
      command: 'web:ready',
      output: 'Gear Studio Web Workspace\nStandard Stack: HTML5, CSS3, JavaScript (ESM), JSON\nEngine: OpenRouter 3-Key Failover Pool (Key 1 -> Key 2 -> Key 3)\nPersistence: Supabase Database & Auth Ready',
      time: new Date().toLocaleTimeString()
    }
  ]);
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('gear_theme') as 'dark' | 'light') || 'dark';
  });
  const [showPreview, setShowPreview] = useState(false);
  const [isPreviewExpanded, setIsPreviewExpanded] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewDevice, setPreviewDevice] = useState<'pc' | 'tablet' | 'phone' | 'tv'>('pc');
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);
  const [isRotated, setIsRotated] = useState(false);
  const [isInspectorActive, setIsInspectorActive] = useState(false);
  const [inspectedElement, setInspectedElement] = useState<InspectedElementData | null>(null);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [currentSpace, setCurrentSpace] = useState<Space>({ id: '0', name: 'UNTITLED SPACE', updatedAt: 'Just now' });
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [showCreateSpaceModal, setShowCreateSpaceModal] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');
  const [newSpaceDescription, setNewSpaceDescription] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null);
  const [activeTasksCount, setActiveTasksCount] = useState(0);
  const isGenerating = activeTasksCount > 0;
  const [codingFiles, setCodingFiles] = useState<Record<string, string>>({}); // messageId -> fileName
  const [aiSettings, setAiSettings] = useState({
    assistantName: localStorage.getItem('gear_ai_name') || 'Gear AI',
    userName: localStorage.getItem('gear_ai_user_name') || 'developer',
    tone: localStorage.getItem('gear_ai_tone') || 'Precise & Technical',
    length: localStorage.getItem('gear_ai_length') || 'Concise & Direct',
    emojiLevel: localStorage.getItem('gear_ai_emoji') || 'Standard',
    customRules: localStorage.getItem('gear_ai_rules') || ''
  });
  const [strictCommands, setStrictCommands] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showTeamPushNotice, setShowTeamPushNotice] = useState(false);
  const [showVersionsModal, setShowVersionsModal] = useState(false);
  const [spaceVersions, setSpaceVersions] = useState<Array<{
    id: string;
    versionNumber: number;
    label: string;
    timestamp: string;
    filesCount: number;
    author: string;
    filesSnapshot?: FileData[];
  }>>([
    { id: 'v31', versionNumber: 31, label: 'Current Working Copy (Live)', timestamp: 'Just now', filesCount: 3, author: 'You' },
    { id: 'v30', versionNumber: 30, label: 'Exemplar Benchmark & Chat Plan', timestamp: '12 mins ago', filesCount: 3, author: 'Gear AI' },
    { id: 'v29', versionNumber: 29, label: 'Navigation & Component Architecture', timestamp: '35 mins ago', filesCount: 3, author: 'Gear AI' },
    { id: 'v28', versionNumber: 28, label: 'Initial Project Scaffold', timestamp: '1 hour ago', filesCount: 2, author: 'System' },
  ]);
  const [newSnapshotLabel, setNewSnapshotLabel] = useState('');
  const [teamPushCommitMsg, setTeamPushCommitMsg] = useState('Updated workspace code and architecture');
  const [isPushingToTeam, setIsPushingToTeam] = useState(false);
  const [teamPushSuccess, setTeamPushSuccess] = useState(false);
  const [showAiSettings, setShowAiSettings] = useState(false);

  // Auto-sync session username to gear_ai_user_name
  useEffect(() => {
    if (session?.user) {
      const email = session.user.email || '';
      const emailPrefix = email.split('@')[0];
      const username = session.user.user_metadata?.username || emailPrefix || 'developer';
      setAiSettings(prev => {
        if (!localStorage.getItem('gear_ai_user_name') || prev.userName === 'developer') {
          localStorage.setItem('gear_ai_user_name', username);
          return { ...prev, userName: username };
        }
        return prev;
      });
    }
  }, [session]);

  const [showSplash, setShowSplash] = useState(false);
  const [deploymentName, setDeploymentName] = useState('');
  const [isDeploying, setIsDeploying] = useState(false);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [showGitHubModal, setShowGitHubModal] = useState(false);
  const [linkedRepoInfo, setLinkedRepoInfo] = useState<LinkedRepoInfo | null>(null);

  // Load linked GitHub repo for current space
  useEffect(() => {
    if (currentSpace?.id) {
      const stored = localStorage.getItem(`gear_github_repo_${currentSpace.id}`);
      if (stored) {
        try {
          setLinkedRepoInfo(JSON.parse(stored));
        } catch (e) {
          setLinkedRepoInfo(null);
        }
      } else {
        setLinkedRepoInfo(null);
      }
    } else {
      setLinkedRepoInfo(null);
    }
  }, [currentSpace?.id]);

  const [showEnvPage, setShowEnvPage] = useState(false);
  const [envVars, setEnvVars] = useState<{ id: string, name: string, value: string }[]>([]);

  // Load environment variables for the current space
  useEffect(() => {
    if (currentSpace?.id && currentSpace.id !== '0') {
      const stored = localStorage.getItem(`gear_env_${currentSpace.id}`);
      if (stored) {
        try {
          setEnvVars(JSON.parse(stored));
        } catch (e) {
          setEnvVars([]);
        }
      } else {
        setEnvVars([]);
      }
    } else {
      setEnvVars([]);
    }
  }, [currentSpace?.id]);

  // Handler to save environment variables
  const saveEnvVars = (varsList: { id: string, name: string, value: string }[]) => {
    setEnvVars(varsList);
    if (currentSpace?.id && currentSpace.id !== '0') {
      localStorage.setItem(`gear_env_${currentSpace.id}`, JSON.stringify(varsList));
      
      // Keep .env.json inside files array as well so it gets backed up/synchronized in Supabase space_files
      const envJsonStr = JSON.stringify(varsList, null, 2);
      setFiles(prev => {
        const idx = prev.findIndex(f => f.name === '.env.json');
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { name: '.env.json', content: envJsonStr };
          return updated;
        } else {
          return [...prev, { name: '.env.json', content: envJsonStr }];
        }
      });
    }
  };

  // Initialize deployment name when modal opens
  useEffect(() => {
    if (showDeployModal) {
      if (currentSpace.deploymentUrl?.includes('gearstudio.space/')) {
        const slug = currentSpace.deploymentUrl.split('/').pop();
        if (slug) {
          setDeploymentName(slug);
          return;
        }
      }
      setDeploymentName(currentSpace.name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.random().toString(36).substring(2, 7));
    }
  }, [showDeployModal, currentSpace.name, currentSpace.deploymentUrl]);

  // Path-based routing for space viewing
  useEffect(() => {
    const path = window.location.pathname.split('/').filter(Boolean);
    const reservedPaths = ['chat', 'editor', 'dashboard', 'integrations', 'auth', 'domains'];
    
    if (path.length === 1 && !reservedPaths.includes(path[0])) {
      const slug = path[0];
      handleLoadSpaceBySlug(slug);
    }
  }, []);

  const handleLoadSpaceBySlug = async (slug: string) => {
    setIsViewLoading(true);
    setCurrentPage('view');
    try {
      if (!isSupabaseConfigured) {
        const localSpacesStr = localStorage.getItem('gear_spaces_list');
        if (localSpacesStr) {
          try {
            const localSpaces: Space[] = JSON.parse(localSpacesStr);
            const found = localSpaces.find(s => s.vercelProjectName === slug || s.id === slug);
            if (found) {
              const filesStr = localStorage.getItem(`gear_files_${found.id}`);
              const files: FileData[] = filesStr ? JSON.parse(filesStr) : [];
              const combined = generateCombinedCode(files);
              setViewCombinedCode(combined);
              setViewSpace({ space: found, files });
              return;
            }
          } catch (e) {}
        }
        throw new Error('Space not found');
      }

      // Try to find space by vercel_project_name (which we use as slug) or ID
      const { data: spaceData, error: spaceError } = await supabase
        .from('spaces')
        .select('*')
        .or(`vercel_project_name.eq.${slug},id.eq.${slug}`)
        .single();

      if (spaceError || !spaceData) throw new Error('Space not found');

      const { data: filesData, error: filesError } = await supabase
        .from('space_files')
        .select('*')
        .eq('space_id', spaceData.id);

      if (filesError) throw filesError;

      const space: Space = {
        id: spaceData.id,
        name: spaceData.name,
        updatedAt: new Date(spaceData.updated_at).toLocaleString(),
        deploymentUrl: spaceData.deployment_url,
        vercelProjectName: spaceData.vercel_project_name,
        customDomain: spaceData.custom_domain,
        status: spaceData.status,
        isPrivate: spaceData.is_private
      };

      const files: FileData[] = (filesData || []).map(f => ({ name: f.file_name, content: f.content }));
      const combined = generateCombinedCode(files);
      setViewCombinedCode(combined);
      setViewSpace({ space, files });
    } catch (err: any) {
      console.warn('Notice loading space for view:', err?.message || err);
      setCurrentPage('landing');
    } finally {
      setIsViewLoading(false);
    }
  };
  const [isCheckingDomain, setIsCheckingDomain] = useState(false);
  const [isBuyingDomain, setIsBuyingDomain] = useState(false);
  const [domainSearch, setDomainSearch] = useState('');
  const [domainResult, setDomainResult] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [images, setImages] = useState<{ data: string; mimeType: string; name?: string }[]>([]);
  const [logs, setLogs] = useState<{ type: 'log' | 'error' | 'warn'; message: string; timestamp: string }[]>([]);
  const [showLogs, setShowLogs] = useState(false);

  const [files, setFiles] = useState<FileData[]>([]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef<boolean>(true);
  const [showScrollBottom, setShowScrollBottom] = useState<boolean>(false);

  const handleChatScroll = () => {
    const el = chatContainerRef.current;
    if (!el) return;
    const isBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 70;
    isAtBottomRef.current = isBottom;
    setShowScrollBottom(!isBottom);
  };

  const editorLineNumbersRef = useRef<HTMLDivElement>(null);
  const editorTextareaRef = useRef<HTMLTextAreaElement>(null);
  const [editorCursorLine, setEditorCursorLine] = useState<number>(1);
  const [editorCursorCol, setEditorCursorCol] = useState<number>(1);

  const updateEditorCursorPosition = () => {
    if (!editorTextareaRef.current) return;
    const pos = editorTextareaRef.current.selectionStart || 0;
    const val = editorTextareaRef.current.value || '';
    const textBefore = val.slice(0, pos);
    const line = textBefore.split('\n').length;
    const lastNewline = textBefore.lastIndexOf('\n');
    const col = lastNewline === -1 ? pos + 1 : pos - lastNewline;
    setEditorCursorLine(line);
    setEditorCursorCol(col);
  };

  const handleEditorScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (editorLineNumbersRef.current) {
      editorLineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleJumpToLine = (targetLine: number) => {
    if (!editorTextareaRef.current) return;
    const val = files[activeFileIndex]?.content || '';
    const lines = val.split('\n');
    let charIndex = 0;
    for (let i = 0; i < targetLine - 1 && i < lines.length; i++) {
      charIndex += lines[i].length + 1;
    }
    editorTextareaRef.current.focus();
    editorTextareaRef.current.setSelectionRange(charIndex, charIndex);
    setEditorCursorLine(targetLine);
    setEditorCursorCol(1);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const value = textarea.value;

      if (e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        if (value.slice(lineStart, lineStart + 2) === '  ') {
          const newValue = value.slice(0, lineStart) + value.slice(lineStart + 2);
          const newFiles = [...files];
          newFiles[activeFileIndex] = { ...newFiles[activeFileIndex], content: newValue };
          setFiles(newFiles);
          setTimeout(() => {
            textarea.selectionStart = Math.max(lineStart, start - 2);
            textarea.selectionEnd = Math.max(lineStart, end - 2);
            updateEditorCursorPosition();
          }, 0);
        }
      } else {
        const newValue = value.substring(0, start) + '  ' + value.substring(end);
        const newFiles = [...files];
        newFiles[activeFileIndex] = { ...newFiles[activeFileIndex], content: newValue };
        setFiles(newFiles);
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2;
          updateEditorCursorPosition();
        }, 0);
      }
    }
  };

  useEffect(() => {
    if (editorLineNumbersRef.current && editorTextareaRef.current) {
      editorLineNumbersRef.current.scrollTop = editorTextareaRef.current.scrollTop;
    }
    setEditorCursorLine(1);
    setEditorCursorCol(1);
  }, [activeFileIndex]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const currentSpaceRef = useRef<Space>(currentSpace);
  const activeSpaceIdRef = useRef<string>(currentSpace.id);
  useEffect(() => {
    currentSpaceRef.current = currentSpace;
    activeSpaceIdRef.current = currentSpace.id;
  }, [currentSpace]);

  const closeSpaceOperations = () => {
    // 1. Abort any running AI generation stream
    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
      } catch (e) {}
      abortControllerRef.current = null;
    }

    // 2. Reset active generation tasks and live coding file indicators
    setActiveTasksCount(0);
    setCodingFiles({});

    // 3. Stop speech synthesis if speaking
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    // 4. Reset inspector & drawing modes
    setIsInspectorActive(false);
    setInspectedElement(null);
    setIsDrawingMode(false);
  };

  const [isSyncing, setIsSyncing] = useState(false);

  // Initial load of spaces from localStorage (for immediate rendering and offline/guest persistence)
  useEffect(() => {
    try {
      const storedSpacesStr = localStorage.getItem('gear_spaces_list');
      const storedCurrentSpaceId = localStorage.getItem('gear_current_space_id');
      if (storedSpacesStr) {
        const storedSpaces: Space[] = JSON.parse(storedSpacesStr);
        if (Array.isArray(storedSpaces) && storedSpaces.length > 0) {
          setSpaces(storedSpaces);
          const targetSpace = storedSpaces.find(s => s.id === storedCurrentSpaceId) || storedSpaces[0];
          setCurrentSpace(targetSpace);
          loadSpaceFiles(targetSpace.id);
          loadSpaceMessages(targetSpace.id);
          return;
        }
      }
    } catch (e) {
      console.error('Error reading local spaces list:', e);
    }

    // Default initial space if none exists
    loadSpaceFiles(currentSpace.id);
    loadSpaceMessages(currentSpace.id);
  }, []);

  // Load spaces from Supabase when user is authenticated and Supabase is configured
  useEffect(() => {
    if (!session?.user?.id || !isSupabaseConfigured) return;

    const loadSpaces = async () => {
      try {
        const { data, error } = await supabase
          .from('spaces')
          .select('*')
          .eq('user_id', session.user.id)
          .order('updated_at', { ascending: false });

        if (error) {
          console.warn('Notice loading spaces from Supabase:', error.message);
          return;
        }
        if (data && data.length > 0) {
          const formattedSpaces: Space[] = data.map(s => ({
            id: s.id,
            name: s.name,
            description: s.description,
            updatedAt: new Date(s.updated_at).toLocaleString(),
            deploymentUrl: s.deployment_url,
            vercelProjectName: s.vercel_project_name,
            customDomain: s.custom_domain,
            status: s.status,
            isPrivate: s.is_private
          }));
          setSpaces(formattedSpaces);
          localStorage.setItem('gear_spaces_list', JSON.stringify(formattedSpaces));
          
          // If no valid space is selected or current is '0', select the first one
          const currentId = currentSpaceRef.current.id;
          const matching = formattedSpaces.find(s => s.id === currentId);
          if (matching) {
            setCurrentSpace(matching);
            loadSpaceFiles(matching.id);
            loadSpaceMessages(matching.id);
          } else {
            setCurrentSpace(formattedSpaces[0]);
            loadSpaceFiles(formattedSpaces[0].id);
            loadSpaceMessages(formattedSpaces[0].id);
          }
        }
      } catch (err: any) {
        console.warn('Notice loading spaces from Supabase (using local spaces):', err?.message || err);
      }
    };

    loadSpaces();
  }, [session]);

  const loadSpaceFiles = async (spaceId: string) => {
    // 1. Immediately read local files for this specific space
    let foundLocal = false;
    try {
      const localFilesStr = localStorage.getItem(`gear_files_${spaceId}`);
      if (localFilesStr) {
        const localFiles: FileData[] = JSON.parse(localFilesStr);
        if (Array.isArray(localFiles) && localFiles.length > 0) {
          setFiles(localFiles);
          foundLocal = true;
        }
      }
    } catch (e) {}

    // Load space environment variables
    const storedEnv = localStorage.getItem(`gear_env_${spaceId}`);
    if (storedEnv) {
      try {
        setEnvVars(JSON.parse(storedEnv));
      } catch (e) {
        setEnvVars([]);
      }
    } else {
      setEnvVars([]);
    }

    // 2. Fetch from Supabase if authenticated and Supabase is configured
    if (isSupabaseConfigured && session?.user?.id && spaceId !== '0') {
      try {
        const { data, error } = await supabase
          .from('space_files')
          .select('*')
          .eq('space_id', spaceId);

        if (error) {
          console.warn('Notice loading space files from Supabase:', error.message);
        } else if (data && data.length > 0) {
          const loadedFiles = data.map(f => ({ name: f.file_name, content: f.content }));
          setFiles(loadedFiles);
          localStorage.setItem(`gear_files_${spaceId}`, JSON.stringify(loadedFiles));

          // Check for .env.json
          const envFile = loadedFiles.find(f => f.name === '.env.json');
          if (envFile) {
            try {
              const parsed = JSON.parse(envFile.content);
              if (Array.isArray(parsed)) {
                setEnvVars(parsed);
                localStorage.setItem(`gear_env_${spaceId}`, JSON.stringify(parsed));
              }
            } catch (e) {}
          }
          return;
        }
      } catch (err: any) {
        console.warn('Notice loading space files from Supabase (using local files):', err?.message || err);
      }
    }

    // 3. If no files exist locally or remotely for this space, initialize default template
    if (!foundLocal) {
      const initialTemplate: FileData[] = [
        {
          name: 'index.html',
          content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Standard Web Workspace</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <main class="container">
    <header class="header">
      <h1 id="title">Standard Web Workspace</h1>
      <p id="tagline">Built with HTML5, CSS3, JavaScript, and JSON</p>
    </header>
    <section class="card">
      <p id="message">Loading data...</p>
      <button id="action-btn" class="primary-btn">Click Me</button>
    </section>
  </main>
  <script type="module" src="main.js"></script>
</body>
</html>`
        },
        {
          name: 'styles.css',
          content: `/* Modern Clean Stylesheet */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  background-color: #0f172a;
  color: #f8fafc;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.container {
  max-width: 540px;
  width: 100%;
}

.header {
  margin-bottom: 24px;
  text-align: center;
}

.header h1 {
  font-size: 2rem;
  font-weight: 800;
  color: #38bdf8;
  margin-bottom: 8px;
}

.header p {
  color: #94a3b8;
  font-size: 0.95rem;
}

.card {
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 16px;
  padding: 24px;
  text-align: center;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
}

.card p {
  font-size: 1.1rem;
  color: #e2e8f0;
  margin-bottom: 20px;
}

.primary-btn {
  background: #0284c7;
  color: #ffffff;
  border: none;
  padding: 10px 20px;
  font-size: 0.95rem;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.primary-btn:hover {
  background: #0369a1;
  transform: translateY(-1px);
}`
        },
        {
          name: 'main.js',
          content: `// Client-side JavaScript
import data from './data.json';

document.addEventListener('DOMContentLoaded', () => {
  const messageEl = document.getElementById('message');
  const actionBtn = document.getElementById('action-btn');

  if (messageEl && data?.greeting) {
    messageEl.textContent = data.greeting;
  }

  let count = 0;
  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      count++;
      actionBtn.textContent = \`Clicked \${count} time\${count === 1 ? '' : 's'}\`;
      if (messageEl) {
        messageEl.textContent = \`Interactive update #\${count} recorded at \${new Date().toLocaleTimeString()}\`;
      }
    });
  }
});`
        },
        {
          name: 'data.json',
          content: JSON.stringify({
            appName: "Standard Web App",
            greeting: "Hello from data.json! Your standard web environment is ready.",
            version: "1.0.0",
            features: ["HTML5", "CSS3", "JavaScript", "JSON"]
          }, null, 2)
        }
      ];
      setFiles(initialTemplate);
      localStorage.setItem(`gear_files_${spaceId}`, JSON.stringify(initialTemplate));
    }
  };

  const loadSpaceMessages = async (spaceId: string) => {
    // 1. Immediately reset messages & clear current state to avoid showing messages from previous space
    setMessages([]);

    let foundLocal = false;
    try {
      const localMsgsStr = localStorage.getItem(`gear_messages_${spaceId}`);
      if (localMsgsStr) {
        const localMsgs = JSON.parse(localMsgsStr);
        if (Array.isArray(localMsgs) && localMsgs.length > 0) {
          if (activeSpaceIdRef.current === spaceId) {
            setMessages(localMsgs);
            foundLocal = true;
          }
        }
      }
    } catch (e) {
      // Local parse error
    }

    // 2. Fetch strictly from Supabase if authenticated and Supabase is configured
    if (isSupabaseConfigured && session?.user?.id && spaceId !== '0') {
      try {
        const { data, error } = await supabase
          .from('space_messages')
          .select('*')
          .eq('space_id', spaceId)
          .order('created_at', { ascending: true });

        // Ensure user hasn't switched to another space while query was in-flight
        if (activeSpaceIdRef.current !== spaceId) return;

        if (error) {
          console.warn('Notice loading space messages from Supabase:', error.message);
        } else if (data && Array.isArray(data)) {
          // Strictly filter and map messages that belong to this space_id
          const loadedMessages: Message[] = data
            .filter(m => m.space_id === spaceId)
            .map(m => ({
              id: m.id,
              role: m.role as 'user' | 'ai',
              text: m.text,
              type: m.type as any,
              status: m.status as any
            }));
          setMessages(loadedMessages);
          localStorage.setItem(`gear_messages_${spaceId}`, JSON.stringify(loadedMessages));
        } else if (!foundLocal) {
          if (activeSpaceIdRef.current === spaceId) {
            setMessages([]);
          }
        }
      } catch (err: any) {
        console.warn('Notice loading space messages from Supabase (using local messages):', err?.message || err);
      }
    }
  };

  const handleSelectSpace = (space: Space) => {
    // 1. Immediately close all ongoing operations of current space
    closeSpaceOperations();

    // 2. Save current space state locally before switching
    const prevSpaceId = activeSpaceIdRef.current;
    if (prevSpaceId && prevSpaceId !== '0') {
      try {
        localStorage.setItem(`gear_messages_${prevSpaceId}`, JSON.stringify(messages));
        localStorage.setItem(`gear_files_${prevSpaceId}`, JSON.stringify(files));
      } catch (e) {}
    }

    // 3. Clear UI state immediately to prevent any cross-space bleed
    setMessages([]);
    setFiles([]);
    setCodingFiles({});
    activeSpaceIdRef.current = space.id;
    currentSpaceRef.current = space;
    setCurrentSpace(space);
    localStorage.setItem('gear_current_space_id', space.id);

    // 4. Isolated loading for target space
    loadSpaceFiles(space.id);
    loadSpaceMessages(space.id);
  };

  // Local storage auto-sync per space (only for the active space)
  useEffect(() => {
    if (currentSpace?.id && currentSpace.id === activeSpaceIdRef.current && files.length > 0) {
      try {
        localStorage.setItem(`gear_files_${currentSpace.id}`, JSON.stringify(files));
      } catch (e) {}
    }
  }, [currentSpace?.id, files]);

  useEffect(() => {
    if (currentSpace?.id && currentSpace.id === activeSpaceIdRef.current && messages.length > 0) {
      try {
        localStorage.setItem(`gear_messages_${currentSpace.id}`, JSON.stringify(messages));
      } catch (e) {}
    }
  }, [currentSpace?.id, messages]);

  const syncSpaceToSupabase = async (space: Space, spaceFiles: FileData[], spaceMessages: Message[]) => {
    if (!isSupabaseConfigured || !session?.user?.id || space.id === '0') return;
    // Strictly guard: only sync if this space is still the active space
    if (activeSpaceIdRef.current !== space.id) return;

    try {
      setIsSyncing(true);
      // 1. Upsert Space
      const { error: spaceError } = await supabase
        .from('spaces')
        .upsert({
          id: space.id,
          user_id: session.user.id,
          name: space.name,
          description: space.description,
          deployment_url: space.deploymentUrl,
          status: space.status || 'draft',
          is_private: space.isPrivate ?? true,
          updated_at: new Date().toISOString()
        });

      if (spaceError) {
        console.warn('Notice syncing space metadata:', spaceError.message);
        return;
      }

      // 2. Sync Files
      for (const file of spaceFiles) {
        if (activeSpaceIdRef.current !== space.id) return;
        const { error: fileError } = await supabase
          .from('space_files')
          .upsert({
            space_id: space.id,
            file_name: file.name,
            content: file.content,
            updated_at: new Date().toISOString()
          }, { onConflict: 'space_id,file_name' });
        
        if (fileError) {
          console.warn('Notice syncing file:', file.name, fileError.message);
        }
      }

      // 3. Sync Messages strictly tagged for space.id
      if (spaceMessages.length > 0 && activeSpaceIdRef.current === space.id) {
        const messagesToSync = spaceMessages
          .filter(m => m.text && m.text.trim())
          .map(m => ({
            id: m.id,
            space_id: space.id,
            role: m.role,
            text: m.text,
            type: m.type || 'text',
            status: m.status || 'done',
            created_at: new Date().toISOString()
          }));

        const { error: msgError } = await supabase
          .from('space_messages')
          .upsert(messagesToSync, { onConflict: 'id' });

        if (msgError) {
          console.warn('Notice syncing messages:', msgError.message);
        }
      }
    } catch (err: any) {
      console.warn('Notice syncing to Supabase (saved locally):', err?.message || err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Debounced sync
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentSpace.id !== '0' && currentSpace.id === activeSpaceIdRef.current) {
        syncSpaceToSupabase(currentSpace, files, messages);
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [currentSpace, files, messages, session]);

  const handleCreateSpace = async () => {
    if (!newSpaceName.trim()) return;

    // Close any ongoing operations in previous space
    closeSpaceOperations();

    // Save previous space state
    const prevId = activeSpaceIdRef.current;
    if (prevId && prevId !== '0') {
      try {
        localStorage.setItem(`gear_messages_${prevId}`, JSON.stringify(messages));
        localStorage.setItem(`gear_files_${prevId}`, JSON.stringify(files));
      } catch (e) {}
    }

    const newId = generateId();
    const newSpace: Space = {
      id: newId,
      name: newSpaceName,
      description: newSpaceDescription,
      updatedAt: 'Just now',
      status: 'draft'
    };
    
    const initialFiles: FileData[] = [
      {
        name: 'index.html',
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${newSpaceName}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <main class="container">
    <header class="header">
      <h1 id="title">${newSpaceName}</h1>
      <p id="tagline">${newSpaceDescription || 'Standard Web Application'}</p>
    </header>
    <section class="card">
      <p id="message">Loading data...</p>
      <button id="action-btn" class="primary-btn">Click Me</button>
    </section>
  </main>
  <script type="module" src="main.js"></script>
</body>
</html>`
      },
      {
        name: 'styles.css',
        content: `/* Modern Clean Stylesheet */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  background-color: #0f172a;
  color: #f8fafc;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.container {
  max-width: 540px;
  width: 100%;
}

.header {
  margin-bottom: 24px;
  text-align: center;
}

.header h1 {
  font-size: 2rem;
  font-weight: 800;
  color: #38bdf8;
  margin-bottom: 8px;
}

.header p {
  color: #94a3b8;
  font-size: 0.95rem;
}

.card {
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 16px;
  padding: 24px;
  text-align: center;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
}

.card p {
  font-size: 1.1rem;
  color: #e2e8f0;
  margin-bottom: 20px;
}

.primary-btn {
  background: #0284c7;
  color: #ffffff;
  border: none;
  padding: 10px 20px;
  font-size: 0.95rem;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.primary-btn:hover {
  background: #0369a1;
  transform: translateY(-1px);
}`
      },
      {
        name: 'main.js',
        content: `// Client-side JavaScript
import data from './data.json';

document.addEventListener('DOMContentLoaded', () => {
  const messageEl = document.getElementById('message');
  const actionBtn = document.getElementById('action-btn');

  if (messageEl && data?.greeting) {
    messageEl.textContent = data.greeting;
  }

  let count = 0;
  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      count++;
      actionBtn.textContent = \`Clicked \${count} time\${count === 1 ? '' : 's'}\`;
      if (messageEl) {
        messageEl.textContent = \`Interactive update #\${count} recorded at \${new Date().toLocaleTimeString()}\`;
      }
    });
  }
});`
      },
      {
        name: 'data.json',
        content: JSON.stringify({
          appName: newSpaceName,
          greeting: "Hello from data.json! Your standard web environment is ready.",
          version: "1.0.0",
          features: ["HTML5", "CSS3", "JavaScript", "JSON"]
        }, null, 2)
      }
    ];

    const updatedSpaces = [newSpace, ...spaces];
    setSpaces(updatedSpaces);
    localStorage.setItem('gear_spaces_list', JSON.stringify(updatedSpaces));
    localStorage.setItem('gear_current_space_id', newId);
    localStorage.setItem(`gear_files_${newId}`, JSON.stringify(initialFiles));
    localStorage.setItem(`gear_messages_${newId}`, JSON.stringify([]));

    activeSpaceIdRef.current = newId;
    currentSpaceRef.current = newSpace;
    setCurrentSpace(newSpace);
    setFiles(initialFiles);
    setMessages([]);
    setEnvVars([]);
    setNewSpaceName('');
    setNewSpaceDescription('');
    setShowCreateSpaceModal(false);
    setCurrentPage('editor');
    setShowPreview(true);

    if (session?.user?.id) {
      await syncSpaceToSupabase(newSpace, initialFiles, []);
    }
  };

  const handleNewSpace = () => {
    setShowCreateSpaceModal(true);
  };

  const handleCreateNewFile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newFileName.trim();
    if (!trimmed) {
      setIsCreatingFile(false);
      return;
    }
    if (files.some(f => f.name.toLowerCase() === trimmed.toLowerCase())) {
      setIsCreatingFile(false);
      setNewFileName('');
      return;
    }
    let defaultContent = '';
    if (trimmed.endsWith('.html')) {
      defaultContent = '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <title>New Page</title>\n  <link rel="stylesheet" href="styles.css">\n</head>\n<body>\n  <h1>New Page</h1>\n</body>\n</html>';
    } else if (trimmed.endsWith('.css')) {
      defaultContent = '/* Stylesheet */\n';
    } else if (trimmed.endsWith('.json')) {
      defaultContent = '{\n  \n}\n';
    } else if (trimmed.endsWith('.js')) {
      defaultContent = '// JavaScript module\n';
    }
    const updated = [...files, { name: trimmed, content: defaultContent }];
    setFiles(updated);
    setActiveFileIndex(updated.length - 1);
    if (currentSpace?.id) {
      localStorage.setItem(`gear_files_${currentSpace.id}`, JSON.stringify(updated));
    }
    setNewFileName('');
    setIsCreatingFile(false);
  };

  const handleDeleteFile = (fileName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (files.length <= 1) return;
    const updated = files.filter(f => f.name !== fileName);
    setFiles(updated);
    setActiveFileIndex(0);
    if (currentSpace?.id) {
      localStorage.setItem(`gear_files_${currentSpace.id}`, JSON.stringify(updated));
    }
  };

  const handleRunDiagnostic = () => {
    setDiagnosticStatus('Verifying standard website structure (HTML, CSS, JS, JSON)...');
    setTimeout(() => {
      const hasHtml = files.some(f => f.name.endsWith('.html'));
      const hasCss = files.some(f => f.name.endsWith('.css'));
      const hasJs = files.some(f => f.name.endsWith('.js'));
      const hasJson = files.some(f => f.name.endsWith('.json'));
      setDiagnosticStatus(`✓ Website Status: HTML (${hasHtml ? 'Present' : 'None'}), CSS (${hasCss ? 'Present' : 'None'}), JS (${hasJs ? 'Present' : 'None'}), JSON (${hasJson ? 'Present' : 'None'})`);
      setTimeout(() => setDiagnosticStatus(null), 5000);
    }, 600);
  };

  const handleRunActiveFile = () => {
    setShowPreview(true);
    setPreviewKey(k => k + 1);
  };

  const handleExecuteTerminalCommand = async (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    const time = new Date().toLocaleTimeString();

    if (cmd === 'clear') {
      setTerminalHistory([]);
      setLogs([]);
      return;
    }

    if (cmd === 'help') {
      setTerminalHistory(prev => [
        ...prev,
        {
          command: cmd,
          output: 'Available commands:\n  preview           - Launch & refresh live website preview\n  ls                - List all website files\n  cat <file>        - View file contents\n  touch <file>      - Create a new web file\n  rm <file>         - Remove a web file\n  models            - Show active AI models\n  clear             - Clear terminal screen',
          time
        }
      ]);
      return;
    }

    if (cmd === 'ls') {
      const fileList = files.map(f => `  ${f.name} (${f.content.length} bytes)`).join('\n');
      setTerminalHistory(prev => [
        ...prev,
        { command: cmd, output: `Website files (${files.length}):\n${fileList}`, time }
      ]);
      return;
    }

    if (cmd === 'preview' || cmd === 'run') {
      setShowPreview(true);
      setPreviewKey(k => k + 1);
      setTerminalHistory(prev => [
        ...prev,
        { command: cmd, output: '✓ Refreshed live website preview.', time }
      ]);
      return;
    }

    if (cmd.startsWith('cat ')) {
      const targetName = cmd.replace(/^cat\s+/, '').trim();
      const targetFile = files.find(f => f.name.toLowerCase() === targetName.toLowerCase());
      if (targetFile) {
        setTerminalHistory(prev => [
          ...prev,
          { command: cmd, output: targetFile.content || '(empty file)', time }
        ]);
      } else {
        setTerminalHistory(prev => [
          ...prev,
          { command: cmd, output: `cat: ${targetName}: No such file`, time }
        ]);
      }
      return;
    }

    if (cmd.startsWith('touch ')) {
      const targetName = cmd.replace(/^touch\s+/, '').trim();
      if (targetName) {
        if (!files.some(f => f.name.toLowerCase() === targetName.toLowerCase())) {
          const updated = [...files, { name: targetName, content: '' }];
          setFiles(updated);
          setActiveFileIndex(updated.length - 1);
          if (currentSpace?.id) {
            localStorage.setItem(`gear_files_${currentSpace.id}`, JSON.stringify(updated));
          }
          setTerminalHistory(prev => [
            ...prev,
            { command: cmd, output: `✓ Created file: ${targetName}`, time }
          ]);
        } else {
          setTerminalHistory(prev => [
            ...prev,
            { command: cmd, output: `File ${targetName} already exists`, time }
          ]);
        }
      }
      return;
    }

    if (cmd.startsWith('rm ')) {
      const targetName = cmd.replace(/^rm\s+/, '').trim();
      if (targetName && files.length > 1) {
        const updated = files.filter(f => f.name.toLowerCase() !== targetName.toLowerCase());
        setFiles(updated);
        setActiveFileIndex(0);
        if (currentSpace?.id) {
          localStorage.setItem(`gear_files_${currentSpace.id}`, JSON.stringify(updated));
        }
        setTerminalHistory(prev => [
          ...prev,
          { command: cmd, output: `✓ Removed file: ${targetName}`, time }
        ]);
      } else {
        setTerminalHistory(prev => [
          ...prev,
          { command: cmd, output: `Cannot remove file (workspace requires at least 1 file)`, time }
        ]);
      }
      return;
    }

    if (cmd === 'models') {
      setTerminalHistory(prev => [
        ...prev,
        {
          command: cmd,
          output: `Active Model: ${activeModel.toUpperCase()}\n  • ionic: Deep Architecture Web Builder\n  • iconic: High-Speed Web Builder`,
          time
        }
      ]);
      return;
    }

    // Default: unknown command
    setTerminalHistory(prev => [
      ...prev,
      {
        command: cmd,
        output: `command not found: ${cmd}. Type 'help' for available commands.`,
        time
      }
    ]);
  };

  const deleteSpace = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedSpaces = spaces.filter(s => s.id !== id);
    setSpaces(updatedSpaces);
    localStorage.setItem('gear_spaces_list', JSON.stringify(updatedSpaces));
    localStorage.removeItem(`gear_messages_${id}`);
    localStorage.removeItem(`gear_files_${id}`);
    localStorage.removeItem(`gear_env_${id}`);
    
    if (isSupabaseConfigured && session?.user?.id) {
      try {
        await supabase.from('space_messages').delete().eq('space_id', id);
        await supabase.from('space_files').delete().eq('space_id', id);
        await supabase.from('spaces').delete().eq('id', id);
      } catch (err: any) {
        console.warn('Notice deleting space from Supabase:', err?.message || err);
      }
    }

    if (currentSpace.id === id) {
      closeSpaceOperations();
      const nextSpace = updatedSpaces[0] || { id: '0', name: 'NO SPACE', updatedAt: '' };
      activeSpaceIdRef.current = nextSpace.id;
      currentSpaceRef.current = nextSpace;
      setCurrentSpace(nextSpace);
      loadSpaceFiles(nextSpace.id);
      loadSpaceMessages(nextSpace.id);
    }
  };

  const deleteMessage = (id: string) => {
    setMessages(messages.filter(m => m.id !== id));
  };

  const handleExportZip = async (targetSpace?: Space) => {
    const spaceToExport = targetSpace || currentSpace;
    try {
      const zip = new JSZip();

      // Retrieve files: if targetSpace is currentSpace, use files in state; otherwise read from storage
      let filesToExport = files;
      if (targetSpace && targetSpace.id !== currentSpace.id) {
        try {
          const stored = localStorage.getItem(`gear_files_${targetSpace.id}`);
          if (stored) {
            filesToExport = JSON.parse(stored);
          }
        } catch (e) {}
      }

      // 1. Add all project files into the zip
      if (filesToExport && filesToExport.length > 0) {
        filesToExport.forEach(file => {
          const cleanPath = file.name.replace(/^\/+/, '');
          zip.file(cleanPath, file.content || '');
        });
      }

      // 2. Add space manifest / metadata
      const manifest = {
        name: spaceToExport.name,
        description: spaceToExport.description || '',
        exportedAt: new Date().toISOString(),
        filesCount: filesToExport ? filesToExport.length : 0,
        version: '1.0.0'
      };
      zip.file('space.json', JSON.stringify(manifest, null, 2));

      // 3. Generate ZIP blob
      const content = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      });

      // 4. Download file
      const safeName = (spaceToExport.name || 'space')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/-+/g, '-');
      const filename = `${safeName || 'space'}.zip`;

      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (err) {
      console.error('Failed to export space as ZIP:', err);
    }
  };

  useEffect(() => {
    // Only auto-scroll down if user is already at the bottom of the conversation
    if (isAtBottomRef.current && chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'auto'
      });
    }
  }, [messages]);

  useEffect(() => {
    // 1. Try Supabase session if configured
    if (isSupabaseConfigured) {
      supabase.auth.getSession()
        .then((res) => {
          if (res?.data?.session) {
            setSession(res.data.session);
          } else {
            // Check fallback local session if any
            try {
              const stored = localStorage.getItem('gear_auth_session');
              if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed?.user) setSession(parsed);
              }
            } catch (e) {}
          }
        })
        .catch((err) => {
          console.warn('Initial session check note:', err?.message || err);
          try {
            const stored = localStorage.getItem('gear_auth_session');
            if (stored) {
              const parsed = JSON.parse(stored);
              if (parsed?.user) setSession(parsed);
            }
          } catch (e) {}
        });

      let unsubscribe: (() => void) | undefined;
      try {
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session) {
            setSession(session);
          }
        });
        unsubscribe = () => data?.subscription?.unsubscribe();
      } catch (err) {
        console.warn('Supabase auth state listener note:', err);
      }

      return () => {
        if (unsubscribe) unsubscribe();
      };
    } else {
      // 2. Local session recovery when Supabase is not configured
      try {
        const stored = localStorage.getItem('gear_auth_session');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.user) {
            setSession(parsed);
          }
        }
      } catch (e) {}
    }
  }, []);

  // Enforce mandatory authentication: redirect unauthenticated users to auth unless on landing or view
  useEffect(() => {
    const publicPages = ['landing', 'auth', 'view'];
    if (!session && !publicPages.includes(currentPage)) {
      setAuthStep('signup');
      setCurrentPage('auth');
    }
  }, [session, currentPage]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    setAuthError(null);
    try {
      if (isSupabaseConfigured) {
        const { error, data } = await supabase.auth.signUp({
          email: authEmail,
          password: authPassword,
        });
        if (error) throw error;
        if (data?.session) {
          setSession(data.session);
          setCurrentPage('dashboard');
        } else {
          setAuthStep('otp');
        }
      } else {
        if (!authEmail || !authPassword) {
          throw new Error('Please enter a valid email and password');
        }
        if (authPassword.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }
        const userId = 'usr_' + Math.random().toString(36).substring(2, 11);
        const username = authEmail.split('@')[0] || 'developer';
        const newSession = {
          user: {
            id: userId,
            email: authEmail,
            user_metadata: { username }
          }
        };

        const registeredStr = localStorage.getItem('gear_registered_users') || '[]';
        let registered = [];
        try { registered = JSON.parse(registeredStr); } catch (e) {}
        if (!Array.isArray(registered)) registered = [];
        const existing = registered.find((u: any) => u.email?.toLowerCase() === authEmail.toLowerCase());
        if (existing) {
          throw new Error('An account with this email already exists. Please sign in.');
        }
        registered.push({ id: userId, email: authEmail, password: authPassword, username, created_at: new Date().toISOString() });
        localStorage.setItem('gear_registered_users', JSON.stringify(registered));
        localStorage.setItem('gear_auth_session', JSON.stringify(newSession));
        localStorage.setItem('gear_ai_user_name', username);
        setSession(newSession);
        setCurrentPage('dashboard');
      }
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    setAuthError(null);
    try {
      if (isSupabaseConfigured) {
        const { error, data: { session } } = await supabase.auth.verifyOtp({
          email: authEmail,
          token: authOtp,
          type: 'signup',
        });
        if (error) throw error;
        setSession(session);
        setCurrentPage('dashboard');
      } else {
        if (authOtp.length < 4) {
          throw new Error('Please enter a valid verification code');
        }
        const username = authEmail.split('@')[0] || 'developer';
        const newSession = {
          user: {
            id: 'usr_' + Math.random().toString(36).substring(2, 11),
            email: authEmail,
            user_metadata: { username }
          }
        };
        localStorage.setItem('gear_auth_session', JSON.stringify(newSession));
        setSession(newSession);
        setCurrentPage('dashboard');
      }
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    setAuthError(null);
    try {
      if (isSupabaseConfigured) {
        const { error, data } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: authPassword,
        });
        if (error) throw error;
        if (data?.session) {
          setSession(data.session);
        }
        setCurrentPage('dashboard');
      } else {
        if (!authEmail || !authPassword) {
          throw new Error('Please enter your email and password');
        }
        const registeredStr = localStorage.getItem('gear_registered_users') || '[]';
        let registered = [];
        try { registered = JSON.parse(registeredStr); } catch (e) {}
        if (!Array.isArray(registered)) registered = [];
        const existing = registered.find((u: any) => u.email?.toLowerCase() === authEmail.toLowerCase());
        if (existing) {
          if (existing.password !== authPassword) {
            throw new Error('Incorrect password. Please try again.');
          }
          const userSession = {
            user: {
              id: existing.id,
              email: existing.email,
              user_metadata: { username: existing.username || existing.email.split('@')[0] }
            }
          };
          localStorage.setItem('gear_auth_session', JSON.stringify(userSession));
          localStorage.setItem('gear_ai_user_name', existing.username || existing.email.split('@')[0]);
          setSession(userSession);
          setCurrentPage('dashboard');
        } else {
          // If first login with credentials, register account and log in
          const userId = 'usr_' + Math.random().toString(36).substring(2, 11);
          const username = authEmail.split('@')[0] || 'developer';
          const newAccount = { id: userId, email: authEmail, password: authPassword, username, created_at: new Date().toISOString() };
          registered.push(newAccount);
          localStorage.setItem('gear_registered_users', JSON.stringify(registered));
          const userSession = {
            user: {
              id: userId,
              email: authEmail,
              user_metadata: { username }
            }
          };
          localStorage.setItem('gear_auth_session', JSON.stringify(userSession));
          localStorage.setItem('gear_ai_user_name', username);
          setSession(userSession);
          setCurrentPage('dashboard');
        }
      }
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch (e) {}
    }
    localStorage.removeItem('gear_auth_session');
    setSession(null);
    setCurrentPage('landing');
  };

  useEffect(() => {
    setShowSplash(false);
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PREVIEW_LOG') {
        setLogs(prev => [...prev, event.data.log].slice(-100));
      }
      if (event.data?.type === 'BRUSH_ELEMENT_SELECTED') {
        setInspectedElement(event.data.element);
      }
      if (event.data?.type === 'BRUSH_HTML_MUTATED') {
        const newFullHtml = event.data.fullHtml;
        if (newFullHtml) {
          setFiles(prev => {
            const idx = prev.findIndex(f => f.name === 'index.html');
            if (idx >= 0) {
              let cleanHtml = newFullHtml.replace(/<div id="__brush_inspector_overlay"[\s\S]*?<\/div><\/div>/g, '');
              cleanHtml = cleanHtml.replace(/<div id="__brush_inspector_overlay"[\s\S]*?<\/div>/g, '');
              const updated = [...prev];
              updated[idx] = { ...updated[idx], content: cleanHtml };
              return updated;
            }
            return prev;
          });
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Post brush active state to preview iframe whenever it toggles
  useEffect(() => {
    if (previewIframeRef.current && previewIframeRef.current.contentWindow) {
      previewIframeRef.current.contentWindow.postMessage({
        type: 'SET_BRUSH_ACTIVE',
        active: isInspectorActive
      }, '*');
    }
  }, [isInspectorActive]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles || uploadedFiles.length === 0) return;

    Array.from(uploadedFiles).forEach(file => {
      const reader = new FileReader();
      if (file.type.startsWith('image/')) {
        reader.onloadend = () => {
          const resultStr = reader.result as string;
          // Extract base64 data for Gemini inlineData
          const base64Data = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
          const mimeType = file.type || 'image/png';
          
          setImages(prev => [
            ...prev,
            {
              data: base64Data,
              mimeType,
              name: file.name
            }
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        reader.onloadend = () => {
          const content = reader.result as string;
          setInputValue(prev => {
            const prefix = prev ? prev + '\n\n' : '';
            return prefix + `[ATTACHED FILE: ${file.name}]\n\`\`\`\n${content}\n\`\`\``;
          });
        };
        reader.readAsText(file);
      }
    });

    e.target.value = '';
  };

  const handleDebug = () => {
    const errorLogs = logs.filter(l => l.type === 'error');
    if (errorLogs.length === 0) {
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: "🔍 **No error found in logs.**",
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
      return;
    }

    // Is an error is found it should just only send the line of error in the log
    const errorLine = errorLogs[errorLogs.length - 1].message;
    const debugPrompt = `🚨 **Error Found in Log:**\n\`${errorLine}\``;

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      text: debugPrompt,
    };
    setMessages(prev => [...prev, userMessage]);
    
    // Trigger AI passing the exact files and the single line of error to debug
    const fullDebugPrompt = `DEBUGGING REQUEST:\nAn error occurred in the workspace logs:\n"Error: ${errorLine}"\n\nHere are the files in the workspace:\n${files.map(f => `File: ${f.name}\n${f.content}`).join('\n\n')}\n\nPlease analyze and fix the bug specifically linked with this error line.`;
    
    setInputValue('');
    handleSendMessage(fullDebugPrompt);
  };

  const [aiMode, setAiMode] = useState<'fast' | 'complex'>('complex');
  const [combinedCode, setCombinedCode] = useState('');

  const handleApplyPhysicalBrushUpdate = (updates: {
    text?: string;
    classes?: string;
    style?: Record<string, string>;
    remove?: boolean;
    duplicate?: boolean;
  }) => {
    if (previewIframeRef.current && previewIframeRef.current.contentWindow) {
      previewIframeRef.current.contentWindow.postMessage({
        type: 'APPLY_PHYSICAL_BRUSH_UPDATE',
        selector: inspectedElement?.selector,
        updates
      }, '*');
    }
  };

  const handleBrushAiPrompt = (prompt: string, elementContext?: InspectedElementData) => {
    let fullPrompt = prompt;
    if (elementContext) {
      fullPrompt = `[PHYSICAL BRUSH TARGET ELEMENT]:\nTag: <${elementContext.tag}>\nSelector: ${elementContext.selector}\nClasses: "${elementContext.classes}"\nCurrent HTML:\n\`\`\`html\n${elementContext.html}\n\`\`\`\n\nUSER REQUEST FOR THIS SPECIFIC ELEMENT:\n${prompt}`;
    }
    handleSendMessage(fullPrompt);
  };

  const handleSendDrawingToAi = (dataUrl: string) => {
    const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    setImages(prev => [
      ...prev,
      {
        data: base64Data,
        mimeType: 'image/png',
        name: 'brush_sketch_annotation.png'
      }
    ]);
    const drawingPrompt = `[PHYSICAL FREEHAND BRUSH SKETCH]: I have physically drawn annotations and visual notes over the application preview canvas. Please analyze the highlighted regions/arrows/marks in the attached sketch and implement the corresponding visual and layout changes in the workspace code.`;
    handleSendMessage(drawingPrompt);
  };

  const handleApplyCode = (fileName: string, content: string) => {
    const isPatch = content.includes('<<<<<<< SEARCH') && content.includes('=======');
    const index = files.findIndex(f => f.name === fileName);
    if (index > -1) {
      const newFiles = [...files];
      const nextContent = isPatch 
        ? applySurgicalPatch(newFiles[index].content, content.trim())
        : content.trim();
      newFiles[index] = { ...newFiles[index], content: nextContent };
      setFiles(newFiles);
      setActiveFileIndex(index);
    } else {
      const newFiles = [...files, { name: fileName, content: content.trim() }];
      setFiles(newFiles);
      setActiveFileIndex(newFiles.length - 1);
    }
    setCurrentPage('editor');
  };

  const handleOpenFile = (fileName: string) => {
    const index = files.findIndex(f => f.name === fileName);
    if (index > -1) {
      setActiveFileIndex(index);
    } else {
      const newFiles = [...files, { name: fileName, content: '' }];
      setFiles(newFiles);
      setActiveFileIndex(newFiles.length - 1);
    }
    setCurrentPage('editor');
  };

  const generateCombinedCode = (spaceFiles: FileData[]) => {
    const htmlFile = spaceFiles.find(f => f.name === 'index.html');
    let html = htmlFile?.content || '<div id="root"></div>';
    
    // Extract body content if index.html is a full document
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

    // Collect all CSS files
    const cssFiles = spaceFiles.filter(f => f.name.endsWith('.css'));
    const cssContent = cssFiles.map(f => `/* ${f.name} */\n${f.content}`).join('\n\n');

    // Build comprehensive environment variables object
    const envObj: Record<string, string> = {};
    
    // 1. Load from current space envVars state
    envVars.forEach(v => {
      if (v && v.name) {
        envObj[v.name] = v.value || '';
      }
    });

    // 2. Load from localStorage if present
    if (currentSpace?.id && currentSpace.id !== '0') {
      try {
        const stored = localStorage.getItem(`gear_env_${currentSpace.id}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            parsed.forEach((item: any) => {
              if (item && item.name) {
                envObj[item.name] = item.value || '';
              }
            });
          }
        }
      } catch (e) {}
    }

    // 3. Also inspect .env.json file in space files
    const envFile = spaceFiles.find(f => f.name === '.env.json');
    if (envFile) {
      try {
        const parsed = JSON.parse(envFile.content);
        if (Array.isArray(parsed)) {
          parsed.forEach((item: any) => {
            if (item && item.name) {
              envObj[item.name] = item.value || '';
            }
          });
        }
      } catch (e) {}
    }

    // 4. Default fallbacks if GEMINI_API_KEY is not defined but stored locally
    if (!envObj['GEMINI_API_KEY'] && !envObj['API_KEY']) {
      const savedKey = localStorage.getItem('gear_gemini_key') || localStorage.getItem('gear_api_key') || (import.meta.env.VITE_GEAR_API as string) || (import.meta.env.VITE_GEMINI_API_KEY as string);
      if (savedKey) {
        envObj['GEMINI_API_KEY'] = savedKey;
        envObj['API_KEY'] = savedKey;
      }
    }

    // Strip redundant script tags from HTML that point to workspace files
    const localFileNames = spaceFiles.map(f => f.name);
    const cleanWorkspaceScriptTags = (contentStr: string) => {
      let res = contentStr;
      localFileNames.forEach(fn => {
        const escaped = fn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`<script[^>]*src=['"](?:\\.\\/)?${escaped}['"][^>]*>[\\s\\S]*?<\\/script>`, 'gi');
        res = res.replace(regex, '');
      });
      // Replace import.meta.env in inline HTML scripts
      res = res.replace(/import\.meta\.env/g, '(window.importMetaEnv || window.process.env || window.ENV)');
      return res;
    };

    headContent = cleanWorkspaceScriptTags(headContent);
    bodyContent = cleanWorkspaceScriptTags(bodyContent);

    // Collect all JS files as modules
    const jsFiles = spaceFiles.filter(f => f.name.endsWith('.js') || f.name.endsWith('.ts') || f.name.endsWith('.tsx'));
    
    // Construct native ES Module Import Map so separate files can import each other seamlessly
    const importMapObj: { imports: Record<string, string> } = { imports: {} };
    jsFiles.forEach(f => {
      let content = f.content.replace(/import\.meta\.env/g, '(window.importMetaEnv || window.process.env || window.ENV)');
      const dataUri = `data:text/javascript;charset=utf-8,${encodeURIComponent(content)}`;
      importMapObj.imports[`./${f.name}`] = dataUri;
      importMapObj.imports[`/${f.name}`] = dataUri;
      importMapObj.imports[f.name] = dataUri;
      if (f.name.startsWith('src/')) {
        const withoutSrc = f.name.replace(/^src\//, '');
        importMapObj.imports[`./${withoutSrc}`] = dataUri;
        importMapObj.imports[withoutSrc] = dataUri;
      }
    });

    // Register JSON files in import map so `import data from './data.json'` works natively
    const jsonFiles = spaceFiles.filter(f => f.name.endsWith('.json'));
    jsonFiles.forEach(f => {
      const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(f.content)}`;
      importMapObj.imports[`./${f.name}`] = dataUri;
      importMapObj.imports[`/${f.name}`] = dataUri;
      importMapObj.imports[f.name] = dataUri;
    });

    // Helper to safely serialize JSON into inline script tags without breaking HTML parsers
    const safeJsonForScript = (obj: any): string => {
      return JSON.stringify(obj)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
    };

    // Create virtual files map for fetch('data.json') / fetch('./styles.css') etc.
    // Exclude .html files to prevent unescaped HTML content from breaking script blocks
    const virtualFilesMap: Record<string, string> = {};
    spaceFiles.forEach(f => {
      if (!f.name.endsWith('.html')) {
        virtualFilesMap[f.name] = f.content;
        virtualFilesMap['./' + f.name] = f.content;
        virtualFilesMap['/' + f.name] = f.content;
      }
    });
    const importMapScript = `<script type="importmap">${safeJsonForScript(importMapObj)}</script>`;

    const scripts = jsFiles.map(f => {
      let content = f.content.replace(/import\.meta\.env/g, '(window.importMetaEnv || window.process.env || window.ENV)');
      const safeContent = content.replace(/<\/script>/gi, '<\\/script>');
      return `
        <script type="module" data-filename="${f.name}">
          ${safeContent}
        </script>
      `;
    }).join('\n');

    return `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <script>
            (function() {
              var env = ${safeJsonForScript(envObj)};
              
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
              
              // Directly expose keys onto global scope for quick access
              var reserved = ['location', 'document', 'window', 'top', 'parent', 'self', 'length', 'name', 'status', 'origin', 'history', 'customElements'];
              for (var k in env) {
                if (k && !reserved.includes(k)) {
                  try {
                    window[k] = env[k];
                    globalThis[k] = env[k];
                  } catch(e) {}
                }
              }
              
              // Log active secrets to preview console
              var secretKeys = Object.keys(env);
              if (secretKeys.length > 0) {
                console.log('⚡ [Gear Live Environment] ' + secretKeys.length + ' secret(s) injected into runtime:', secretKeys);
              }
              
              try {
                window.dispatchEvent(new CustomEvent('gear:env-ready', { detail: env }));
              } catch(e) {}

              // Virtual fetch interceptor for local files (data.json, styles.css, etc.)
              var virtualFiles = ${safeJsonForScript(virtualFilesMap)};
              var origFetch = window.fetch;
              window.fetch = function(input, init) {
                var urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : String(input));
                var clean = urlStr.replace(/^https?:\/\/[^\/]+\//, '').replace(/^\.\//, '');
                if (virtualFiles[urlStr] !== undefined || virtualFiles[clean] !== undefined || virtualFiles['./' + clean] !== undefined) {
                  var fileData = virtualFiles[urlStr] !== undefined ? virtualFiles[urlStr] : (virtualFiles[clean] !== undefined ? virtualFiles[clean] : virtualFiles['./' + clean]);
                  var isJson = urlStr.endsWith('.json') || clean.endsWith('.json');
                  return Promise.resolve(new Response(fileData, {
                    status: 200,
                    statusText: 'OK',
                    headers: new Headers({
                      'Content-Type': isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8'
                    })
                  }));
                }
                return origFetch.apply(window, arguments);
              };
            })();
          </script>
          <script src="https://cdn.tailwindcss.com"></script>
          <script src="https://unpkg.com/lucide@latest"></script>
          <script>
            (function() {
              const originalLog = console.log;
              const originalError = console.error;
              const originalWarn = console.warn;
              
              const sendToParent = (type, args) => {
                window.parent.postMessage({
                  type: 'PREVIEW_LOG',
                  log: {
                    type,
                    message: args.map(arg => {
                      try {
                        return typeof arg === 'object' ? JSON.stringify(arg) : String(arg);
                      } catch (e) {
                        return String(arg);
                      }
                    }).join(' '),
                    timestamp: new Date().toLocaleTimeString()
                  }
                }, '*');
              };

              console.log = (...args) => {
                originalLog.apply(console, args);
                sendToParent('log', args);
              };
              console.error = (...args) => {
                originalError.apply(console, args);
                sendToParent('error', args);
              };
              console.warn = (...args) => {
                originalWarn.apply(console, args);
                sendToParent('warn', args);
              };

              window.onerror = (message, source, lineno, colno, error) => {
                sendToParent('error', [message, \`at \${lineno}:\${colno}\`]);
              };

              // Prevent loading Gear Studio inside this iframe via relative links
              document.addEventListener('click', function(e) {
                const anchor = e.target.closest('a');
                if (anchor) {
                  const href = anchor.getAttribute('href');
                  if (href) {
                    if (href.startsWith('#')) return;
                    const isRelative = !/^[a-z]+:\/\//i.test(href);
                    const isHostDomain = href.includes(window.location.host);
                    if (isRelative || isHostDomain) {
                      e.preventDefault();
                      sendToParent('warn', ['Navigation within preview prevented to avoid reloading workspace.']);
                    }
                  }
                }
              }, true);
            })();
          </script>
          <script>
            // Physical Brush Inspector and DOM Mutation Bridge
            (function() {
              let isBrushActive = ${isInspectorActive ? 'true' : 'false'};
              let hoveredEl = null;
              let selectedEl = null;
              let highlightOverlay = null;

              function ensureOverlay() {
                if (!highlightOverlay) {
                  highlightOverlay = document.createElement('div');
                  highlightOverlay.id = '__brush_inspector_overlay';
                  highlightOverlay.style.position = 'fixed';
                  highlightOverlay.style.pointerEvents = 'none';
                  highlightOverlay.style.zIndex = '999999';
                  highlightOverlay.style.border = '2px dashed #6366f1';
                  highlightOverlay.style.backgroundColor = 'rgba(99, 102, 241, 0.15)';
                  highlightOverlay.style.borderRadius = '6px';
                  highlightOverlay.style.transition = 'all 0.05s ease';
                  highlightOverlay.style.display = 'none';
                  
                  const badge = document.createElement('div');
                  badge.id = '__brush_badge';
                  badge.style.position = 'absolute';
                  badge.style.top = '-22px';
                  badge.style.left = '0';
                  badge.style.backgroundColor = '#4f46e5';
                  badge.style.color = '#ffffff';
                  badge.style.fontFamily = 'ui-monospace, monospace';
                  badge.style.fontSize = '10px';
                  badge.style.padding = '2px 6px';
                  badge.style.borderRadius = '4px';
                  badge.style.whiteSpace = 'nowrap';
                  badge.style.fontWeight = 'bold';
                  badge.style.boxShadow = '0 2px 8px rgba(0,0,0,0.5)';
                  highlightOverlay.appendChild(badge);

                  document.body.appendChild(highlightOverlay);
                }
              }

              function getElementSelector(el) {
                if (!el || el === document.body || el === document.documentElement) return 'body';
                if (el.id) return '#' + el.id;
                let path = [];
                while (el && el.nodeType === Node.ELEMENT_NODE && el !== document.body && el !== document.documentElement) {
                  let selector = el.nodeName.toLowerCase();
                  if (el.className && typeof el.className === 'string' && el.className.trim()) {
                    const firstClass = el.className.trim().split(/\s+/)[0];
                    if (firstClass && !firstClass.includes(':') && !firstClass.includes('[')) {
                      selector += '.' + firstClass;
                    }
                  }
                  let siblingIndex = 1;
                  let sibling = el.previousElementSibling;
                  while (sibling) {
                    if (sibling.nodeName.toLowerCase() === el.nodeName.toLowerCase()) {
                      siblingIndex++;
                    }
                    sibling = sibling.previousElementSibling;
                  }
                  selector += ':nth-of-type(' + siblingIndex + ')';
                  path.unshift(selector);
                  el = el.parentElement;
                }
                return path.join(' > ');
              }

              function updateOverlay(el) {
                ensureOverlay();
                if (!el || el === document.body || el === document.documentElement || el.id === '__brush_inspector_overlay' || (highlightOverlay && highlightOverlay.contains(el))) {
                  if (highlightOverlay) highlightOverlay.style.display = 'none';
                  return;
                }
                const rect = el.getBoundingClientRect();
                highlightOverlay.style.display = 'block';
                highlightOverlay.style.top = rect.top + 'px';
                highlightOverlay.style.left = rect.left + 'px';
                highlightOverlay.style.width = rect.width + 'px';
                highlightOverlay.style.height = rect.height + 'px';
                
                const badge = document.getElementById('__brush_badge');
                if (badge) {
                  let tagText = '<' + el.tagName.toLowerCase();
                  if (el.id) tagText += '#' + el.id;
                  else if (el.classList && el.classList.length > 0) tagText += '.' + el.classList[0];
                  tagText += '>';
                  badge.textContent = tagText + ' ' + Math.round(rect.width) + '×' + Math.round(rect.height);
                }
              }

              window.addEventListener('mousemove', function(e) {
                if (!isBrushActive) return;
                const target = e.target;
                if (target && target !== highlightOverlay && (!highlightOverlay || !highlightOverlay.contains(target))) {
                  hoveredEl = target;
                  updateOverlay(target);
                }
              }, true);

              window.addEventListener('click', function(e) {
                if (!isBrushActive) return;
                e.preventDefault();
                e.stopPropagation();
                
                const target = e.target;
                if (target && target !== highlightOverlay && (!highlightOverlay || !highlightOverlay.contains(target))) {
                  selectedEl = target;
                  updateOverlay(target);
                  
                  const computed = window.getComputedStyle(target);
                  const rect = target.getBoundingClientRect();
                  
                  window.parent.postMessage({
                    type: 'BRUSH_ELEMENT_SELECTED',
                    element: {
                      tag: target.tagName.toLowerCase(),
                      id: target.id || '',
                      classes: target.className || '',
                      text: target.innerText || target.textContent || '',
                      html: target.outerHTML,
                      selector: getElementSelector(target),
                      styles: {
                        color: computed.color,
                        backgroundColor: computed.backgroundColor,
                        fontSize: computed.fontSize,
                        fontWeight: computed.fontWeight,
                        padding: computed.padding,
                        margin: computed.margin,
                        borderRadius: computed.borderRadius,
                        textAlign: computed.textAlign,
                        display: computed.display,
                        borderColor: computed.borderColor,
                        borderWidth: computed.borderWidth
                      },
                      rect: {
                        top: rect.top,
                        left: rect.left,
                        width: rect.width,
                        height: rect.height
                      }
                    }
                  }, '*');
                }
              }, true);

              // Listen for physical brush updates from parent
              window.addEventListener('message', function(event) {
                if (!event.data) return;
                
                if (event.data.type === 'SET_BRUSH_ACTIVE') {
                  isBrushActive = !!event.data.active;
                  if (!isBrushActive && highlightOverlay) {
                    highlightOverlay.style.display = 'none';
                  }
                }

                if (event.data.type === 'APPLY_PHYSICAL_BRUSH_UPDATE') {
                  const { selector, updates } = event.data;
                  let target = null;
                  if (selector) {
                    try {
                      target = document.querySelector(selector);
                    } catch(e) {}
                  }
                  if (!target && selectedEl) target = selectedEl;
                  
                  if (target) {
                    if (updates.text !== undefined) {
                      target.innerText = updates.text;
                    }
                    if (updates.classes !== undefined) {
                      target.className = updates.classes;
                    }
                    if (updates.style) {
                      Object.assign(target.style, updates.style);
                    }
                    if (updates.remove) {
                      target.remove();
                      if (highlightOverlay) highlightOverlay.style.display = 'none';
                    }
                    if (updates.duplicate) {
                      const clone = target.cloneNode(true);
                      target.parentNode?.insertBefore(clone, target.nextSibling);
                    }
                    
                    if (!updates.remove) {
                      updateOverlay(target);
                    }

                    if (highlightOverlay) highlightOverlay.style.display = 'none';
                    const fullDocHtml = document.documentElement.outerHTML;

                    window.parent.postMessage({
                      type: 'BRUSH_HTML_MUTATED',
                      fullHtml: fullDocHtml
                    }, '*');
                  }
                }
              });
            })();
          </script>
          ${importMapScript}
          ${headContent}
          <style>
            #root { min-height: 100vh; }
            .markdown-body { color: inherit; }
            ${cssContent}
          </style>
        </head>
        <body>
          ${bodyContent}
          ${scripts}
          <script type="module">
            // Initialize Lucide icons
            const initLucide = () => {
              if (window.lucide && typeof window.lucide.createIcons === 'function') {
                window.lucide.createIcons();
              }
            };

            if (document.readyState === 'complete') {
              initLucide();
            } else {
              window.addEventListener('load', initLucide);
            }

            // Also watch for DOM changes to re-initialize icons
            const observer = new MutationObserver((mutations) => {
              // Throttled re-init
              if (window.lucideTimeout) clearTimeout(window.lucideTimeout);
              window.lucideTimeout = setTimeout(initLucide, 100);
            });
            observer.observe(document.body, { childList: true, subtree: true });
          </script>
        </body>
      </html>
    `;
  };

  useEffect(() => {
    setIsSyncing(true);
    const combined = generateCombinedCode(files);
    setCombinedCode(combined);
    setIsSyncing(false);
  }, [files, envVars, currentSpace?.id]);

  const handleAddToCart = (domain: any) => {
    if (!cart.some(item => item.domain === domain.domain)) {
      setCart(prev => [...prev, domain]);
    }
  };

  const handleRemoveFromCart = (domainName: string) => {
    setCart(prev => prev.filter(item => item.domain !== domainName));
  };

  const handleCheckDomain = async () => {
    if (!domainSearch.trim()) return;
    setIsCheckingDomain(true);
    setDomainResult(null);
    try {
      const response = await fetch(`/api/domains/check?domain=${domainSearch}`);
      const data = await response.json();
      if (response.ok) {
        setDomainResult(data);
      } else {
        throw new Error(data.error || 'Failed to check domain');
      }
    } catch (error: any) {
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: `❌ **Domain check failed**\n\n${error.message}`,
        isError: true,
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
      setCurrentPage('chat');
    } finally {
      setIsCheckingDomain(false);
    }
  };

  const handleBuyDomain = async (domainToBuy?: any) => {
    const target = domainToBuy || cart[0];
    if (!target) return;
    
    setIsBuyingDomain(true);
    try {
      const response = await fetch('/api/domains/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: target.domain,
          vercelProjectId: currentSpace.vercelProjectName || currentSpace.name.toLowerCase().replace(/\s+/g, '-') || 'gear-studio-space'
        })
      });
      const data = await response.json();
      if (response.ok) {
        const aiMessage: Message = {
          id: generateId(),
          role: 'ai',
          text: `🎉 **Domain ${target.domain} purchased and configured!**\n\nYour space will be accessible at https://${target.domain} once DNS propagation is complete (usually 5-10 minutes).`,
          status: 'done'
        };
        setMessages(prev => [...prev, aiMessage]);
        setCart(prev => prev.filter(item => item.domain !== target.domain));
        
        // Update space deployment URL
        const deploymentUrl = `https://${target.domain}`;
        const updatedSpace = { 
          ...currentSpace, 
          deploymentUrl,
          customDomain: target.domain,
          vercelProjectName: currentSpace.vercelProjectName || currentSpace.name.toLowerCase().replace(/\s+/g, '-')
        };
        setCurrentSpace(updatedSpace);
        setSpaces(prev => prev.map(s => s.id === currentSpace.id ? updatedSpace : s));
        
        if (session?.user?.id) {
          await syncSpaceToSupabase(updatedSpace, files, messages);
        }
        
        setCurrentPage('chat');
      } else {
        throw new Error(data.error || 'Purchase failed');
      }
    } catch (error: any) {
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: `❌ **Purchase failed**\n\n${error.message}`,
        isError: true,
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
      setCurrentPage('chat');
    } finally {
      setIsBuyingDomain(false);
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    setIsBuyingDomain(true);
    setShowCart(false);
    
    const results = [];
    const errors = [];

    for (const item of cart) {
      try {
        const response = await fetch('/api/domains/buy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            domain: item.domain,
            vercelProjectId: process.env.VERCEL_PROJECT_ID || 'gear-studio-project'
          })
        });
        const data = await response.json();
        if (response.ok) {
          results.push(item.domain);
        } else {
          errors.push({ domain: item.domain, error: data.error || 'Purchase failed' });
        }
      } catch (error: any) {
        errors.push({ domain: item.domain, error: error.message });
      }
    }

    if (results.length > 0) {
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: `🎉 **Successfully purchased ${results.length} domain${results.length > 1 ? 's' : ''}!**\n\n${results.map(d => `- ${d}`).join('\n')}\n\nYour spaces will be accessible once DNS propagation is complete (usually 5-10 minutes).`,
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
      setCart(prev => prev.filter(item => !results.includes(item.domain)));

        // Update space deployment URL with the first successful domain
        if (results.length > 0) {
          const deploymentUrl = `https://${results[0]}`;
          const updatedSpace = { ...currentSpace, deploymentUrl, customDomain: results[0] };
          setCurrentSpace(updatedSpace);
          setSpaces(prev => prev.map(s => s.id === currentSpace.id ? updatedSpace : s));
          
          if (session?.user?.id) {
            await syncSpaceToSupabase(updatedSpace, files, messages);
          }
        }
    }

    if (errors.length > 0) {
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: `❌ **Failed to purchase ${errors.length} domain${errors.length > 1 ? 's' : ''}:**\n\n${errors.map(e => `- ${e.domain}: ${e.error}`).join('\n')}`,
        isError: true,
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
    }

    setIsBuyingDomain(false);
    setCurrentPage('chat');
  };

  const syncDeploymentToSupabase = async (spaceId: string, url: string, inspectUrl: string | null) => {
    if (!isSupabaseConfigured || !session?.user?.id || spaceId === '0') return;

    try {
      const { error } = await supabase
        .from('deployments')
        .insert({
          space_id: spaceId,
          url: url,
          inspect_url: inspectUrl,
          status: 'ready',
          created_at: new Date().toISOString()
        });

      if (error) {
        console.warn('Notice syncing deployment to Supabase:', error.message);
      }
    } catch (err: any) {
      console.warn('Notice syncing deployment to Supabase:', err?.message || err);
    }
  };

  const handleDeploy = async () => {
    if (files.length === 0) return;
    
    const slug = (deploymentName || currentSpace.name).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    
    if (!slug) {
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: `❌ **Invalid URL name.** Please provide a valid name for your space URL.`,
        isError: true,
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
      return;
    }

    setIsDeploying(true);
    setShowDeployModal(false);
    try {
      // 1. Check if slug is already taken by another space (if Supabase is configured)
      if (isSupabaseConfigured) {
        try {
          const { data: existingSpace } = await supabase
            .from('spaces')
            .select('id')
            .eq('vercel_project_name', slug)
            .neq('id', currentSpace.id)
            .maybeSingle();
            
          if (existingSpace) {
            throw new Error(`The URL gearstudio.space/${slug} is already taken. Please choose a different name.`);
          }
        } catch (checkErr: any) {
          if (checkErr.message?.includes('already taken')) throw checkErr;
          console.warn('Notice checking slug availability:', checkErr?.message || checkErr);
        }
      }

      // 2. Deploy to Render (for backend/CDN reliability)
      const response = await fetch('/api/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: slug,
          files: files,
          platform: 'render'
        })
      });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Render deployment failed');
      }

      const renderUrl = data.url;
      const folderUrl = `https://gearstudio.space/${slug}`;
      
      // 3. Update current space and spaces list
      const updatedSpace: Space = { 
        ...currentSpace, 
        deploymentUrl: folderUrl, // Primary URL is the folder
        vercelProjectName: slug,
        status: 'deployed'
      };
      
      setCurrentSpace(updatedSpace);
      setSpaces(prev => prev.map(s => s.id === currentSpace.id ? updatedSpace : s));
      
      if (session?.user?.id) {
        await syncSpaceToSupabase(updatedSpace, files, messages);
        await syncDeploymentToSupabase(currentSpace.id, folderUrl, data.inspectUrl);
      }
      
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: `🚀 **Space published successfully!**\n\nYour space is live at: [${folderUrl}](${folderUrl})\n\nTemporary Render URL: [${renderUrl}](${renderUrl})\n\nIt's now accessible like a folder on our website.`,
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
      setCurrentPage('chat');
      
    } catch (error: any) {
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: `❌ **Publishing failed**\n\n${error.message}`,
        isError: true,
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
      setCurrentPage('chat');
    } finally {
      setIsDeploying(false);
    }
  };

  const logUsageToSupabase = async (model: string, promptTokens?: number, completionTokens?: number) => {
    if (!isSupabaseConfigured || !session?.user?.id) return;

    try {
      await supabase
        .from('usage_logs')
        .insert({
          user_id: session.user.id,
          space_id: currentSpace.id === '0' ? null : currentSpace.id,
          model: model,
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          created_at: new Date().toISOString()
        });
    } catch (err: any) {
      console.warn('Notice logging usage to Supabase:', err?.message || err);
    }
  };

  const handleSendMessage = async (overrideInput?: string) => {
    const currentImages = [...images];
    const inputToUse = overrideInput || inputValue || (currentImages.length > 0 ? 'Analyze the attached image/file and build the complete application matching this design and layout.' : '');
    if (!inputToUse.trim() && currentImages.length === 0) return;

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      text: inputToUse,
    };

    setMessages(prev => [...prev, userMessage]);
    isAtBottomRef.current = true;
    setShowScrollBottom(false);
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
    const currentInput = inputToUse;
    if (!overrideInput) setInputValue('');
    setImages([]); // Clear images after sending
    setActiveTasksCount(prev => prev + 1);
    setShowPreview(false);
    const aiMessageId = generateId();
    const targetSpaceId = currentSpace.id;
    const targetSpaceName = currentSpace.name;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const history = messages.reduce((acc: { role: "user" | "model"; parts: { text: string }[] }[], m) => {
        const role = m.role === 'user' ? 'user' : 'model';
        // Ensure alternating roles
        if (acc.length > 0 && acc[acc.length - 1].role === role) {
          acc[acc.length - 1].parts[0].text += `\n\n${m.text}`;
        } else {
          acc.push({ role, parts: [{ text: m.text }] });
        }
        return acc;
      }, []);

      const stream = await generateCodeResponseStream(
        currentInput, 
        currentImages, 
        files, 
        history, 
        { ...aiSettings, activeModel }, 
        envVars,
        { spaceId: targetSpaceId, spaceName: targetSpaceName }
      );
      let fullResponse = "";
      
      // If user aborted or switched space while waiting for response:
      if (controller.signal.aborted || activeSpaceIdRef.current !== targetSpaceId) {
        return;
      }

      // Add initial AI message
      setMessages(prev => {
        if (activeSpaceIdRef.current !== targetSpaceId) return prev;
        return [...prev, {
          id: aiMessageId,
          role: 'ai',
          text: '',
          status: 'generating'
        }];
      });

      for await (const chunk of stream) {
        if (controller.signal.aborted || activeSpaceIdRef.current !== targetSpaceId) {
          break;
        }

        const chunkText = chunk.text;
        if (!chunkText) continue;
        
        fullResponse += chunkText;
        
        // Update Chat Text directly with live streaming response
        setMessages(prev => {
          if (activeSpaceIdRef.current !== targetSpaceId) return prev;
          return prev.map(m => 
            m.id === aiMessageId ? { ...m, text: fullResponse, status: 'generating' } : m
          );
        });

        // 2. Incremental File Parsing (Full files & Surgical Patches)
        const codeBlockRegex = /```(\w+)?(?::([a-zA-Z0-9._\-/]+))?\n([\s\S]*?)(?:```|$)/g;
        const fileTagRegex = /FILE:\s*([a-zA-Z0-9._\-/]+)\n([\s\S]*?)(?=FILE:|$|```)/g;
        
        let updates: { name: string, content: string, isPatch?: boolean }[] = [];
        let lastFile = "";

        let blockMatch;
        while ((blockMatch = codeBlockRegex.exec(fullResponse)) !== null) {
          const lang = blockMatch[1] || '';
          const fileName = blockMatch[2];
          const rawCode = blockMatch[3].trim();

          if (fileName) {
            const isPatch = lang === 'patch' || lang === 'diff' || (rawCode.includes('<<<<<<< SEARCH') && rawCode.includes('======='));
            updates.push({ name: fileName, content: rawCode, isPatch });
            lastFile = fileName;
          }
        }

        let tagMatch;
        while ((tagMatch = fileTagRegex.exec(fullResponse)) !== null) {
          const fileName = tagMatch[1].trim();
          const rawCode = tagMatch[2].trim();
          const isPatch = rawCode.includes('<<<<<<< SEARCH') && rawCode.includes('=======');
          updates.push({ name: fileName, content: rawCode, isPatch });
          lastFile = fileName;
        }

        if (updates.length > 0 && activeSpaceIdRef.current === targetSpaceId) {
          setFiles(prev => {
            const next = [...prev];
            updates.forEach(update => {
              const idx = next.findIndex(f => f.name === update.name);
              if (idx > -1) {
                if (update.isPatch) {
                  const patched = applySurgicalPatch(next[idx].content, update.content);
                  next[idx] = { ...next[idx], content: patched };
                } else {
                  next[idx] = { ...next[idx], content: update.content };
                }
              } else {
                // New file or subfolder file
                next.push({ name: update.name, content: update.content });
              }
            });
            // Update local storage for active space immediately
            try {
              localStorage.setItem(`gear_files_${targetSpaceId}`, JSON.stringify(next));
            } catch (e) {}
            return next;
          });
          
          if (lastFile) {
            setCodingFiles(prev => ({ ...prev, [aiMessageId]: lastFile }));
          }
        }
      }

      if (controller.signal.aborted || activeSpaceIdRef.current !== targetSpaceId) {
        return;
      }

      setCodingFiles(prev => {
        const next = { ...prev };
        delete next[aiMessageId];
        return next;
      });

      const updatedMessages = messages.concat([
        userMessage,
        { id: aiMessageId, role: 'ai', text: fullResponse, status: 'done' }
      ]);

      setMessages(prev => prev.map(m => 
        m.id === aiMessageId ? { ...m, text: fullResponse, status: 'done' } : m
      ));

      // Final processing for space name
      if (currentSpace.id === '0' && messages.length === 0) {
        const generatedName = currentInput.toUpperCase().slice(0, 20);
        const slug = generatedName.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.random().toString(36).substring(2, 6);
        const deploymentUrl = `https://gearstudio.space/${slug}`;
        const newSpaceId = generateId();
        const newSpace: Space = { 
          ...currentSpace, 
          name: generatedName, 
          id: newSpaceId, 
          deploymentUrl,
          status: 'draft'
        };
        setCurrentSpace(newSpace);
        const nextSpaces = [newSpace, ...spaces];
        setSpaces(nextSpaces);
        localStorage.setItem('gear_spaces_list', JSON.stringify(nextSpaces));
        localStorage.setItem('gear_current_space_id', newSpaceId);
        localStorage.setItem(`gear_files_${newSpaceId}`, JSON.stringify(files));
        localStorage.setItem(`gear_messages_${newSpaceId}`, JSON.stringify(updatedMessages));

        if (session?.user?.id) {
          await syncSpaceToSupabase(newSpace, files, updatedMessages);
        }
      } else if (currentSpace.id !== '0') {
        localStorage.setItem(`gear_messages_${currentSpace.id}`, JSON.stringify(updatedMessages));
        if (session?.user?.id) {
          await syncSpaceToSupabase(currentSpace, files, updatedMessages);
        }
      }

      if (session?.user?.id) {
        await logUsageToSupabase('iconic');
      }

    } catch (error: any) {
      if (controller.signal.aborted || activeSpaceIdRef.current !== targetSpaceId) {
        return;
      }

      console.error("Error generating code:", error);
      
      let errorMessage = "An unexpected error occurred. Please try again.";
      
      // Handle Groq and Gemini error structures
      try {
        const errorData = typeof error === 'string' ? JSON.parse(error) : error;
        if (error?.message?.includes('No Groq API Key found') || error?.message?.includes('Intelligence Engine Key required') || errorData?.message?.includes('No Groq API Key found')) {
          errorMessage = "🔑 Engine Key Required: Please configure your API key in Settings or click the 'Set Engine Key' button in the toolbar to power Ionic and Iconic project builders.";
        } else if (error?.message?.includes('Invalid API Key') || error?.message?.includes('gsk_') || error?.message?.includes('Groq returned')) {
          errorMessage = `⚠️ Access Error: ${error.message}. Please verify your API Key in Settings.`;
        } else if (errorData?.error?.code === 429 || errorData?.status === 'RESOURCE_EXHAUSTED' || error?.message?.includes('429')) {
          errorMessage = "⚠️ Quota Exceeded: You've reached the rate limit for your API key. Please wait a moment before trying again.";
        } else if (errorData?.error?.code === 403 || errorData?.status === 'PERMISSION_DENIED' || error?.message?.includes('403')) {
          errorMessage = "⚠️ Permission Denied: The API key does not have permission to access the requested model. Please check your credentials in Settings.";
        } else if (errorData?.error?.message) {
          errorMessage = errorData.error.message;
        } else if (error?.message?.includes('http status code: 0')) {
          errorMessage = "⚠️ Connection Error: Request failed. Please check your internet connection or verify your API key in Settings.";
        } else if (error?.message) {
          errorMessage = error.message;
        }
      } catch (e) {
        if (error?.message) errorMessage = error.message;
      }

      setMessages(prev => {
        if (activeSpaceIdRef.current !== targetSpaceId) return prev;
        const exists = prev.some(m => m.id === aiMessageId);
        if (exists) {
          return prev.map(m => m.id === aiMessageId ? { ...m, text: errorMessage, isError: true, status: 'done' } : m);
        }
        return [...prev, {
          id: generateId(),
          role: 'ai',
          text: errorMessage,
          isError: true,
          status: 'done'
        }];
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setActiveTasksCount(prev => Math.max(0, prev - 1));
      setImages([]);
    }
  };

  const handleAnalyze = () => {
    if (images.length === 0) {
      const aiMessage: Message = {
        id: generateId(),
        role: 'ai',
        text: "Please upload an image first so I can analyze it for you! 📸",
        status: 'done'
      };
      setMessages(prev => [...prev, aiMessage]);
      return;
    }
    setInputValue("Analyze these images and tell me how I can implement them or improve my code based on them.");
    handleSendMessage();
  };

  if (currentPage === 'landing') {
    return (
      <LandingPage
        session={session}
        showSplash={showSplash}
        setCurrentPage={setCurrentPage}
        setAuthStep={setAuthStep}
      />
    );
  }

  if (currentPage === 'view') {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col items-center justify-center">
        {isViewLoading ? (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
            <p className="text-sm text-gray-500 uppercase tracking-widest font-black animate-pulse">Loading Space...</p>
          </div>
        ) : viewSpace ? (
          <div className="w-full h-screen flex flex-col">
            <div className="h-12 border-b border-[#262626] flex items-center justify-between px-6 bg-[#0F0F0F] z-50">
               <div className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-indigo-600/20 rounded flex items-center justify-center">
                    <Zap className="w-3 h-3 text-indigo-500" />
                  </div>
                  <h1 className="text-[10px] font-black text-white uppercase tracking-widest">{viewSpace.space.name}</h1>
               </div>
               <div className="flex items-center gap-4">
                 <button 
                   onClick={() => setCurrentPage('landing')}
                   className="text-[10px] font-bold text-gray-500 hover:text-white uppercase tracking-widest transition-colors"
                 >
                   Built with Gear Studio
                 </button>
               </div>
            </div>
            <div className="flex-1 bg-white relative">
               <iframe 
                 srcDoc={viewCombinedCode}
                 className="w-full h-full border-none"
                 title={viewSpace.space.name}
                 sandbox="allow-scripts allow-modals allow-forms allow-popups allow-same-origin"
               />
            </div>
          </div>
        ) : (
          <div className="text-center p-8">
            <div className="w-20 h-20 bg-[#111] border border-[#262626] rounded-3xl flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-black tracking-tighter mb-2">Space Not Found</h2>
            <p className="text-gray-500 text-sm mb-8">The space you're looking for doesn't exist or has been removed.</p>
            <button 
              onClick={() => setCurrentPage('landing')} 
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase rounded-xl transition-all"
            >
              Go Back Home
            </button>
          </div>
        )}
      </div>
    );
  }

  // Mandatory Authentication: If user is not logged in, enforce AuthPage
  if (!session || currentPage === 'auth') {
    return (
      <AuthPage
        authStep={authStep}
        setAuthStep={setAuthStep}
        authEmail={authEmail}
        setAuthEmail={setAuthEmail}
        authPassword={authPassword}
        setAuthPassword={setAuthPassword}
        authOtp={authOtp}
        setAuthOtp={setAuthOtp}
        authError={authError}
        isAuthLoading={isAuthLoading}
        isSupabaseConfigured={isSupabaseConfigured}
        handleSignUp={handleSignUp}
        handleVerifyOtp={handleVerifyOtp}
        handleLogin={handleLogin}
        setCurrentPage={setCurrentPage}
      />
    );
  }

  if (currentPage === 'settings') {
    return (
      <SettingsPage
        spaces={spaces}
        activeModel={activeModel}
        setActiveModel={(model) => {
          setActiveModel(model);
          localStorage.setItem('gear_active_model', model);
        }}
        themeMode={themeMode}
        setThemeMode={setThemeMode}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        onClose={() => setCurrentPage('dashboard')}
      />
    );
  }

  if (currentPage === 'integrations') {
    return (
      <IntegrationsPage
        setCurrentPage={setCurrentPage}
        showShelf={showShelf}
        setShowShelf={setShowShelf}
        connectedIntegrations={connectedIntegrations}
        setConnectedIntegrations={setConnectedIntegrations}
        integrationsTab={integrationsTab}
        setIntegrationsTab={setIntegrationsTab}
        configuringIntegration={configuringIntegration}
        setConfiguringIntegration={setConfiguringIntegration}
      />
    );
  }

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeInOut" }}
            className="fixed inset-0 z-[100] bg-[#0A0A0A] flex items-center justify-center overflow-hidden"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="relative w-full h-full flex items-center justify-center p-8"
            >
              <img
                src="https://www.dropbox.com/scl/fi/u97h69xds0zmerbe69pmw/1774586031153-2.png?rlkey=tg24ppj129i9xv5286n8owh5m&st=dp6m0lrf&dl=1"
                alt="Gear Studio Splash"
                className="max-w-full max-h-full object-contain"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4">
                <div className="w-48 h-1 bg-[#262626] rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 3, ease: "easeInOut" }}
                    className="h-full bg-blue-600"
                  />
                </div>
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em] animate-pulse">Initializing Gear Studio...</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {currentPage === 'domains' ? (
        <div className="flex flex-col h-screen bg-[#0A0A0A] text-white font-sans overflow-hidden">
          {/* Domain Header */}
          <div className="h-16 border-b border-[#262626] flex items-center justify-between px-8 bg-[#0F0F0F] z-20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600/20 rounded-lg flex items-center justify-center">
                <Globe className="w-4 h-4 text-indigo-500" />
              </div>
              <h2 className="text-lg font-bold text-white tracking-tight">Domain Management</h2>
            </div>
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowCart(!showCart)}
                className="relative p-2 hover:bg-[#262626] rounded-lg transition-all group"
              >
                <ShoppingCart className="w-5 h-5 text-gray-400 group-hover:text-white" />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {cart.length}
                  </span>
                )}
              </button>
              <button 
                onClick={() => setCurrentPage('chat')}
                className="px-4 py-2 bg-[#1A1A1A] hover:bg-[#262626] border border-[#333] rounded-lg text-[10px] font-bold text-gray-400 hover:text-white uppercase tracking-widest transition-all"
              >
                Back to Workspace
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-12 custom-scrollbar">
            <div className="max-w-5xl mx-auto space-y-16">
              {/* Connected Domains */}
              <section>
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-1">Connected Domains</h3>
                    <p className="text-sm text-gray-400">Manage your active domains and subdomains</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {currentSpace.deploymentUrl ? (
                    <div className="p-6 bg-[#0F0F0F] border border-[#262626] rounded-2xl flex flex-col justify-between group hover:border-indigo-500/50 transition-all shadow-xl">
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center">
                          <Check className="w-5 h-5 text-green-500" />
                        </div>
                        <div className="px-2 py-1 bg-green-500/10 rounded text-[8px] font-bold text-green-500 uppercase tracking-widest">
                          Active
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white mb-1">{currentSpace.deploymentUrl.replace('https://', '')}</p>
                        <p className="text-[10px] text-gray-500 uppercase tracking-widest">Render Domain</p>
                      </div>
                      <div className="mt-6 pt-6 border-t border-[#262626] flex items-center justify-between">
                        <button 
                          onClick={() => window.open(currentSpace.deploymentUrl, '_blank')}
                          className="text-[10px] font-bold text-indigo-500 hover:text-indigo-400 uppercase tracking-widest flex items-center gap-2"
                        >
                          Visit Site <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="col-span-full p-12 border border-dashed border-[#262626] rounded-3xl flex flex-col items-center justify-center text-center bg-[#0F0F0F]/50">
                      <div className="w-16 h-16 bg-[#1A1A1A] rounded-2xl flex items-center justify-center mb-6">
                        <Globe className="w-8 h-8 text-gray-600" />
                      </div>
                      <h4 className="text-lg font-bold text-white mb-2">No domains connected</h4>
                      <p className="text-sm text-gray-500 mb-8 max-w-sm">
                        Deploy your space to get a free subdomain or search below to register a custom domain.
                      </p>
                      <button 
                        onClick={() => setShowDeployModal(true)}
                        className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase rounded-xl transition-all shadow-2xl shadow-blue-600/20 flex items-center gap-3"
                      >
                        <Zap className="w-4 h-4" />
                        Get URL
                      </button>
                    </div>
                  )}
                </div>
              </section>

              <div className="h-[1px] bg-gradient-to-r from-transparent via-[#262626] to-transparent" />

              {/* Search Section */}
              <section>
                <div className="text-center mb-12">
                  <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-2">Register Custom Domain</h3>
                  <h4 className="text-3xl font-black text-white tracking-tighter">Find your perfect identity</h4>
                </div>
                
                <div className="relative max-w-3xl mx-auto">
                  <div className="absolute -inset-1 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl blur opacity-20 group-focus-within:opacity-40 transition-all" />
                  <div className="relative flex items-center">
                    <input 
                      type="text"
                      value={domainSearch}
                      onChange={(e) => setDomainSearch(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleCheckDomain()}
                      placeholder="Search for your perfect domain (e.g. mycoolapp.com)"
                      className="w-full bg-[#0F0F0F] border border-[#262626] rounded-3xl px-8 py-6 text-lg focus:outline-none focus:border-indigo-500/50 transition-all shadow-2xl"
                    />
                    <button 
                      onClick={handleCheckDomain}
                      disabled={isCheckingDomain || !domainSearch.trim()}
                      className="absolute right-3 top-3 bottom-3 px-8 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold uppercase rounded-2xl transition-all flex items-center gap-3 shadow-xl"
                    >
                      {isCheckingDomain ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                      Search
                    </button>
                  </div>
                </div>

                {/* Results */}
                {domainResult && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-12 max-w-3xl mx-auto"
                  >
                    <div className={`p-8 rounded-3xl border flex items-center justify-between shadow-2xl ${domainResult.available ? 'bg-indigo-600/5 border-indigo-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
                      <div className="flex items-center gap-6">
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${domainResult.available ? 'bg-indigo-600/20' : 'bg-red-500/20'}`}>
                          {domainResult.available ? <Globe className="w-8 h-8 text-indigo-500" /> : <X className="w-8 h-8 text-red-500" />}
                        </div>
                        <div>
                          <h4 className="text-2xl font-black text-white tracking-tight">{domainResult.domain}</h4>
                          <p className={`text-xs font-bold uppercase tracking-widest ${domainResult.available ? 'text-indigo-400' : 'text-red-400'}`}>
                            {domainResult.available ? 'Available for registration' : (domainResult.status || 'Already taken')}
                          </p>
                        </div>
                      </div>
                      
                      {domainResult.available && (
                        <div className="flex items-center gap-8">
                          <div className="text-right">
                            <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">Yearly Price</p>
                            <p className="text-3xl font-black text-white">${domainResult.price} <span className="text-xs font-normal text-gray-500">{domainResult.currency}</span></p>
                          </div>
                          <button 
                            onClick={() => handleAddToCart(domainResult)}
                            className="px-8 py-4 bg-white text-black hover:bg-indigo-500 hover:text-white font-bold rounded-2xl transition-all shadow-2xl"
                          >
                            Add to Cart
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </section>
            </div>
          </div>
        </div>
        ) : (
          <div className="flex flex-col h-screen bg-[#0A0A0A] text-white font-sans overflow-hidden">
            {/* Top Header */}
            {['dashboard', 'projects', 'spaces', 'features', 'solutions', 'pricing', 'about', 'overview', 'teams', 'market', 'account'].includes(currentPage) ? (
              <header className="h-12 border-b border-[#262626] flex items-center justify-between px-4 bg-[#0F0F0F] z-10">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsLeftMenuOpen(true)}
                    className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-[#262626] transition-colors"
                    title="Open Menu"
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                  <span className="font-black text-xs tracking-tighter uppercase text-gray-300 ml-1">GEAR STUDIO</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{spaces.length} Spaces Connected</span>
                </div>
              </header>
            ) : (
              <header className="h-12 border-b border-[#262626] flex items-center justify-between px-3 bg-[#0F0F0F] z-20 select-none">
                {/* Left controls: Back button + Mode icons (>_ </ > ▶ ⚙) */}
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      closeSpaceOperations();
                      setCurrentPage('spaces');
                    }}
                    className="w-7 h-7 rounded-full bg-[#1A1A1A] hover:bg-[#262626] border border-[#333] text-gray-300 hover:text-white flex items-center justify-center transition-all shadow-sm cursor-pointer"
                    title="Back to Spaces"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>

                  <div className="h-4 w-[1px] bg-[#262626] mx-0.5" />

                  <div className="flex items-center gap-1 bg-[#141414] p-1 rounded-xl border border-[#222]">
                    <button 
                      onClick={() => setShowLogs(!showLogs)}
                      className={`p-1.5 rounded-lg transition-all flex items-center justify-center ${showLogs ? 'bg-white text-black shadow-md' : 'text-gray-400 hover:text-white hover:bg-[#222]'}`}
                      title="Console / Terminal"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                    </button>

                    <button 
                      onClick={() => {
                        setCurrentPage('editor');
                        setShowPreview(false);
                        setShowEnvPage(false);
                      }}
                      className={`p-1.5 rounded-lg transition-all flex items-center justify-center ${currentPage === 'editor' && !showPreview && !showEnvPage ? 'bg-white text-black shadow-md' : 'text-gray-400 hover:text-white hover:bg-[#222]'}`}
                      title="Code Editor"
                    >
                      <Code className="w-3.5 h-3.5" />
                    </button>

                    <button 
                      onClick={() => {
                        setShowPreview(!showPreview);
                        setShowEnvPage(false);
                        if (currentPage !== 'editor') {
                          setCurrentPage('editor');
                        }
                      }}
                      className={`px-2 py-1 rounded-lg text-xs font-mono transition-all flex items-center gap-1 ${showPreview ? 'bg-white text-black shadow-md' : 'text-gray-400 hover:text-white hover:bg-[#222]'}`}
                      title="Play / Preview (▶)"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </button>

                    <button 
                      onClick={() => setCurrentPage('settings')}
                      className={`px-2 py-1 rounded-lg text-xs transition-all flex items-center ${(currentPage as string) === 'settings' ? 'bg-white text-black shadow-md' : 'text-gray-400 hover:text-white hover:bg-[#222]'}`}
                      title="Settings (⚙)"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                  </div>



                  {/* Model Switcher Pill */}
                  <button
                    onClick={() => {
                      const next = activeModel === 'ionic' ? 'iconic' : 'ionic';
                      setActiveModel(next);
                      localStorage.setItem('gear_active_model', next);
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${
                      activeModel === 'ionic'
                        ? 'bg-amber-950/70 border-amber-600/60 text-amber-300 hover:bg-amber-900/70'
                        : 'bg-blue-950/70 border-blue-600/60 text-blue-300 hover:bg-blue-900/70'
                    }`}
                    title={`Active Engine: ${activeModel === 'ionic' ? 'Ionic (Gemini 3 Flash)' : 'Iconic (Gemini 3.1 Flash Lite / 3.5 Flash Lite fallback)'}. Click to switch.`}
                  >
                    {activeModel === 'ionic' ? (
                      <>
                        <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className="font-mono">ionic</span>
                        <span className="text-[9px] px-1 py-0.2 bg-amber-900/80 rounded text-amber-200">gemini 3</span>
                      </>
                    ) : (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                        <span className="font-mono">iconic</span>
                        <span className="text-[9px] px-1 py-0.2 bg-blue-900/80 rounded text-blue-200">gemini 3.1</span>
                      </>
                    )}
                  </button>

                  {/* Engine Status Indicator */}
                  <div
                    id="top-bar-groq-key-pill"
                    className="px-2 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border bg-[#141414] border-neutral-800 text-emerald-400 select-none"
                    title="Platform-Managed Engine Active"
                  >
                    <Key className="w-3 h-3 text-emerald-400" />
                    <span className="font-mono text-[10px]">
                      Engine Active
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  </div>
                </div>

                {/* Right controls: Secrets, Plugins, Export, Help, Three Dot Menu (containing Versions & Push to Team) */}
                <div className="flex items-center gap-2 relative">
                  <button 
                    onClick={() => {
                      setShowEnvPage(true);
                      setShowPreview(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 border ${showEnvPage ? 'bg-neutral-800 text-white border-neutral-600' : 'bg-[#141414] text-gray-300 hover:text-white border-[#262626] hover:bg-[#1A1A1A]'}`}
                    title="Secrets & Environment Variables"
                  >
                    <Key className="w-3.5 h-3.5 text-neutral-300" />
                    <span>Secrets</span>
                  </button>

                  <button 
                    onClick={() => setCurrentPage('integrations')}
                    className="px-2.5 py-1 bg-[#141414] hover:bg-[#1A1A1A] border border-[#262626] text-gray-300 hover:text-white rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5"
                    title="Plugins & Integrations"
                  >
                    <PluginIcon className="w-3.5 h-3.5 text-neutral-300" />
                    <span>Plugins</span>
                  </button>

                  {/* GitHub Direct Sync Button */}
                  <button 
                    id="header-github-push-button"
                    onClick={() => setShowGitHubModal(true)}
                    className={`px-2.5 py-1 border rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                      linkedRepoInfo
                        ? 'bg-neutral-900 hover:bg-neutral-800 text-white border-neutral-700'
                        : 'bg-[#141414] hover:bg-[#1C1C1C] text-neutral-300 hover:text-white border-[#262626]'
                    }`}
                    title={linkedRepoInfo ? `Linked to ${linkedRepoInfo.fullName} (Click to push updates)` : 'Push code to GitHub repository'}
                  >
                    <Github className="w-3.5 h-3.5 text-white" />
                    <span>{linkedRepoInfo ? 'Update GitHub' : 'GitHub'}</span>
                    {linkedRepoInfo && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    )}
                  </button>

                  <button 
                    onClick={() => handleExportZip()}
                    className="px-2.5 py-1 bg-[#141414] hover:bg-[#1A1A1A] border border-[#262626] text-gray-300 hover:text-white rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    title="Export Space Code (ZIP)"
                  >
                    <Download className="w-3.5 h-3.5 text-neutral-300" />
                    <span>Export</span>
                  </button>

                  <button 
                    onClick={() => setShowHelpModal(true)}
                    className="w-7 h-7 rounded-lg bg-[#141414] hover:bg-[#1A1A1A] border border-[#262626] text-gray-400 hover:text-white flex items-center justify-center transition-all text-xs font-bold"
                    title="Help & Info"
                  >
                    <HelpCircle className="w-4 h-4 text-gray-400 hover:text-white" />
                  </button>

                  {/* Three Dot Options Button (contains Versions, Push to Team, Deploy, etc.) */}
                  <button 
                    id="three-dot-options-button"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isMenuOpen ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-[#262626]'}`}
                    title="Workspace Options (Versions, Push to Team, Deploy)"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  <AnimatePresence>
                    {isMenuOpen && (
                      <>
                        <div 
                          className="fixed inset-0 z-30" 
                          onClick={() => setIsMenuOpen(false)} 
                        />
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.96 }}
                          transition={{ duration: 0.15 }}
                          className="absolute top-full right-0 mt-2 w-64 bg-[#0F0F0F] border border-[#262626] rounded-2xl shadow-2xl z-40 overflow-hidden"
                        >
                          {/* Header / Current Space Status */}
                          <div className="px-3.5 py-2.5 border-b border-[#222] bg-[#141414] flex items-center justify-between">
                            <div className="truncate pr-2">
                              <span className="text-[9px] uppercase tracking-wider text-neutral-500 font-bold block">Space Workspace</span>
                              <span className="text-xs font-bold text-white truncate block">{currentSpace.name}</span>
                            </div>
                            <span className="px-2 py-0.5 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono text-[9px] font-bold rounded-full">
                              v{spaceVersions[0]?.versionNumber || 31}
                            </span>
                          </div>

                          {/* Primary Actions: Versions & Push to Team */}
                          <div className="p-2 space-y-1.5 bg-[#0F0F0F]">
                            {/* Versions option */}
                            <button 
                              id="menu-versions-button"
                              onClick={() => {
                                setIsMenuOpen(false);
                                setShowVersionsModal(true);
                              }}
                              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-800 text-white transition-all group cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-black border border-neutral-700 flex items-center justify-center text-white">
                                  <History className="w-3.5 h-3.5" />
                                </div>
                                <div className="text-left">
                                  <span className="font-bold block text-[11px] leading-tight text-white">Versions</span>
                                  <span className="text-[9px] text-neutral-400 font-mono leading-tight">
                                    Version ({spaceVersions[0]?.versionNumber || 31}) • {spaceVersions.length} snapshots
                                  </span>
                                </div>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-white transition-colors" />
                            </button>

                            {/* Push to GitHub repository option */}
                            <button 
                              id="menu-push-to-github-button"
                              onClick={() => {
                                setIsMenuOpen(false);
                                setShowGitHubModal(true);
                              }}
                              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs bg-[#1C1C1C] hover:bg-[#252525] text-white font-bold transition-all border border-[#2E2E2E] group cursor-pointer shadow-sm"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-white text-black flex items-center justify-center shadow-sm">
                                  <Github className="w-4 h-4" />
                                </div>
                                <div className="text-left">
                                  <span className="font-bold block text-[11px] leading-tight text-white flex items-center gap-1.5">
                                    {linkedRepoInfo ? 'Update GitHub Repo' : 'Push to GitHub'}
                                    {linkedRepoInfo && (
                                      <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 text-[8px] font-mono rounded font-bold">
                                        LINKED
                                      </span>
                                    )}
                                  </span>
                                  <span className="text-[9px] text-neutral-400 font-medium normal-case font-mono leading-tight truncate max-w-[140px] block">
                                    {linkedRepoInfo ? linkedRepoInfo.fullName : 'Commit code directly'}
                                  </span>
                                </div>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-white transition-colors" />
                            </button>

                            {/* Push to team option */}
                            <button 
                              id="menu-push-to-team-button"
                              onClick={() => {
                                setIsMenuOpen(false);
                                setShowTeamPushNotice(true);
                              }}
                              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs bg-white hover:bg-neutral-200 text-black font-black uppercase tracking-wider transition-all shadow-md group cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-neutral-900 flex items-center justify-center text-white">
                                  <Users className="w-3.5 h-3.5" />
                                </div>
                                <div className="text-left">
                                  <span className="font-black block text-[11px] leading-tight text-black">Push to Team</span>
                                  <span className="text-[9px] text-neutral-700 font-medium normal-case font-mono leading-tight">
                                    Sync space & preferences
                                  </span>
                                </div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-black group-hover:translate-x-0.5 transition-transform" />
                            </button>
                          </div>

                          <div className="h-[1px] bg-[#222] my-0.5 mx-2" />

                          {/* Secondary options */}
                          <div className="p-2 pt-1 space-y-0.5">
                            <button 
                              onClick={() => {
                                setIsMenuOpen(false);
                                setShowDeployModal(true);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-neutral-300 hover:text-white hover:bg-[#1A1A1A] transition-all cursor-pointer"
                            >
                              <Globe className="w-3.5 h-3.5 text-neutral-400" />
                              <span>Deploy to Render</span>
                            </button>
                            <button 
                              onClick={() => {
                                setIsMenuOpen(false);
                                setShowEnvPage(true);
                                setShowPreview(false);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-neutral-300 hover:text-white hover:bg-[#1A1A1A] transition-all cursor-pointer"
                            >
                              <Key className="w-3.5 h-3.5 text-neutral-400" />
                              <span>Secrets & Environment</span>
                            </button>
                            <button 
                              onClick={() => {
                                setIsMenuOpen(false);
                                setShowGitHubModal(true);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-neutral-300 hover:text-white hover:bg-[#1A1A1A] transition-all cursor-pointer"
                            >
                              <Code className="w-3.5 h-3.5 text-neutral-400" />
                              <span>Sync to GitHub ({linkedRepoInfo ? 'Linked' : 'Setup'})</span>
                            </button>
                            <button 
                              onClick={() => {
                                setIsMenuOpen(false);
                                handleExportZip();
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-neutral-300 hover:text-white hover:bg-[#1A1A1A] transition-all cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5 text-neutral-400" />
                              <span>Export Space (ZIP)</span>
                            </button>

                            <div className="h-[1px] bg-[#222] my-1" />

                            <button 
                              onClick={async () => {
                                setIsMenuOpen(false);
                                await handleLogout();
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-neutral-400 hover:text-white hover:bg-neutral-900 transition-all cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span>Sign Out</span>
                            </button>
                          </div>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </header>
    )}

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: File Explorer - ONLY shown when inside the project editor */}
        {!showPreview && currentPage === 'editor' && (
          <div className="w-52 border-r border-[#262626] flex flex-col bg-[#0F0F0F] shrink-0 select-none">
            <div className="p-3 border-b border-[#262626] flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3 h-3 text-sky-400" />
                  Website Files
                </p>
                <p className="text-[9px] text-neutral-500 font-mono">html, css, js, json</p>
              </div>
              <button
                onClick={() => setIsCreatingFile(true)}
                className="p-1 hover:bg-[#222] text-gray-400 hover:text-white rounded transition-colors"
                title="Create New Web File"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Inline file creator */}
            {isCreatingFile && (
              <form onSubmit={handleCreateNewFile} className="p-2 border-b border-[#262626] bg-[#141414]">
                <div className="flex items-center gap-1.5 bg-[#0A0A0A] border border-blue-500/50 rounded px-2 py-1">
                  <FileCode className="w-3 h-3 text-blue-400 shrink-0" />
                  <input
                    autoFocus
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="e.g. about.html, script.js"
                    className="w-full bg-transparent text-xs text-white placeholder:text-neutral-600 focus:outline-none font-mono"
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setIsCreatingFile(false);
                        setNewFileName('');
                      }
                    }}
                  />
                </div>
                <div className="flex justify-end gap-1 mt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingFile(false);
                      setNewFileName('');
                    }}
                    className="px-2 py-0.5 text-[9px] text-neutral-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2 py-0.5 text-[9px] bg-blue-600 hover:bg-blue-500 text-white font-bold rounded"
                  >
                    Add
                  </button>
                </div>
              </form>
            )}

            <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {files.map((file, idx) => {
                if (file.name === '.env.json') return null;
                const lower = file.name.toLowerCase();
                const IconComponent = lower.endsWith('.html') ? Globe : lower.endsWith('.css') ? Palette : lower.endsWith('.json') ? Braces : FileCode;
                const iconColor = lower.endsWith('.html') ? 'text-orange-400' : lower.endsWith('.css') ? 'text-sky-400' : lower.endsWith('.json') ? 'text-amber-400' : 'text-yellow-400';

                return (
                  <div
                    key={file.name}
                    onClick={() => {
                      setActiveFileIndex(idx);
                      setCurrentPage('editor');
                      setShowPreview(false);
                      setShowEnvPage(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 transition-all cursor-pointer group ${
                      activeFileIndex === idx && currentPage === 'editor'
                        ? 'bg-neutral-800 text-white font-semibold border border-neutral-700' 
                        : 'hover:bg-[#1A1A1A] text-gray-400 hover:text-gray-200'
                    } ${Object.values(codingFiles).includes(file.name) ? 'ring-1 ring-blue-500/50 animate-pulse' : ''}`}
                  >
                    <div className="flex items-center gap-2 truncate min-w-0">
                      <IconComponent className={`w-3.5 h-3.5 shrink-0 ${activeFileIndex === idx && currentPage === 'editor' ? 'text-white' : iconColor}`} />
                      <span className="truncate text-xs font-mono">{file.name}</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {files.length > 1 && (
                        <button
                          onClick={(e) => handleDeleteFile(file.name, e)}
                          className="p-0.5 text-neutral-500 hover:text-red-400 rounded transition-colors"
                          title={`Delete ${file.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Middle Section: Content Area */}
        <div className="flex-1 flex flex-col bg-[#0A0A0A] relative">
          {currentPage === 'dashboard' ? (
            <Dashboard
              spaces={spaces}
              currentSpace={currentSpace}
              setCurrentSpace={setCurrentSpace}
              loadSpaceFiles={loadSpaceFiles}
              loadSpaceMessages={loadSpaceMessages}
              setCurrentPage={setCurrentPage}
              setShowPreview={setShowPreview}
              handleNewSpace={handleNewSpace}
              deleteSpace={deleteSpace}
              aiSettings={aiSettings}
            />
          ) : (currentPage === 'projects' || currentPage === 'spaces') ? (
            <ProjectsPage
              spaces={spaces}
              currentSpace={currentSpace}
              setCurrentSpace={setCurrentSpace}
              onSelectSpace={handleSelectSpace}
              onExportZip={handleExportZip}
              loadSpaceFiles={loadSpaceFiles}
              loadSpaceMessages={loadSpaceMessages}
              setCurrentPage={setCurrentPage}
              setShowPreview={setShowPreview}
              handleNewSpace={handleNewSpace}
              deleteSpace={deleteSpace}
            />
          ) : currentPage === 'overview' ? (
            <OverviewPage
              spaces={spaces}
              currentSpace={currentSpace}
              setCurrentSpace={setCurrentSpace}
              onSelectSpace={handleSelectSpace}
              loadSpaceFiles={loadSpaceFiles}
              loadSpaceMessages={loadSpaceMessages}
              setCurrentPage={setCurrentPage}
              setShowPreview={setShowPreview}
              handleNewSpace={handleNewSpace}
              deleteSpace={deleteSpace}
              aiSettings={aiSettings}
              setInputValue={setInputValue}
            />
          ) : currentPage === 'teams' ? (
            <TeamsPage
              spaces={spaces}
              currentSpace={currentSpace}
            />
          ) : currentPage === 'market' ? (
            <MarketPage
              currentSpace={currentSpace}
              setCurrentPage={setCurrentPage}
              setShowPreview={setShowPreview}
            />
          ) : currentPage === 'account' ? (
            <AccountPage
              session={session}
              authEmail={authEmail}
              activeModel={activeModel}
              setCurrentPage={setCurrentPage}
              handleSignOut={handleLogout}
            />
          ) : currentPage === 'integrations' ? (
            <IntegrationsPage
              setCurrentPage={setCurrentPage}
              showShelf={showShelf}
              setShowShelf={setShowShelf}
              connectedIntegrations={connectedIntegrations}
              setConnectedIntegrations={setConnectedIntegrations}
              integrationsTab={integrationsTab}
              setIntegrationsTab={setIntegrationsTab}
              configuringIntegration={configuringIntegration}
              setConfiguringIntegration={setConfiguringIntegration}
              onOpenGitHubModal={() => setShowGitHubModal(true)}
            />
          ) : currentPage === 'features' ? (
            <FeaturesPage />
          ) : currentPage === 'solutions' ? (
            <SolutionsPage />
          ) : currentPage === 'pricing' ? (
            <PricingPage />
          ) : currentPage === 'about' ? (
            <AboutUsPage />
          ) : currentPage === 'chat' ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 bg-blue-600/10 rounded-2xl flex items-center justify-center mb-6 border border-blue-600/20">
                <Zap className="w-8 h-8 text-blue-500" />
              </div>
              <h1 className="text-2xl font-black tracking-tighter mb-2">What are we building today?</h1>
              <p className="text-gray-500 text-sm max-w-md mb-8">
                Describe your idea and I'll generate the code, design, and structure for you.
              </p>
              <div className="grid grid-cols-2 gap-3 w-full max-w-lg">
                <button 
                  onClick={() => {
                    setInputValue("Build a modern landing page for a SaaS product");
                    setShowPreview(false);
                  }}
                  className="p-4 bg-[#0F0F0F] border border-[#262626] rounded-xl text-left hover:border-blue-600/50 transition-all group"
                >
                  <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-1">Landing Page</p>
                  <p className="text-xs text-gray-400 group-hover:text-gray-200">Modern SaaS landing page with dark theme</p>
                </button>
                <button 
                  onClick={() => {
                    setInputValue("Create a real-time chat application with glassmorphism UI");
                    setShowPreview(false);
                  }}
                  className="p-4 bg-[#0F0F0F] border border-[#262626] rounded-xl text-left hover:border-blue-600/50 transition-all group"
                >
                  <p className="text-[10px] font-bold text-purple-500 uppercase tracking-widest mb-1">Web App</p>
                  <p className="text-xs text-gray-400 group-hover:text-gray-200">Real-time chat with glassmorphism design</p>
                </button>
              </div>
            </div>
          ) : showEnvPage ? (
            <EnvironmentVariablesPage
              currentSpace={currentSpace}
              envVars={envVars}
              saveEnvVars={saveEnvVars}
              onClose={() => setShowEnvPage(false)}
            />
          ) : showPreview ? (
            <div className="flex-1 flex flex-col overflow-hidden bg-[#0A0A0A] relative">
              {/* Preview Header / Device Bar */}
              <div className="h-11 border-b border-[#262626] bg-[#0F0F0F] flex items-center justify-between px-4 select-none shrink-0 gap-3">
                {/* Left: Preview Title & Paintbrush Inspector */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                  </div>
                  <div className="h-4 w-[1px] bg-[#262626] mx-1" />
                  <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5 mr-1">
                    <Eye className="w-3.5 h-3.5 text-neutral-300" />
                    <span>Preview</span>
                  </span>

                  {/* Physical Brush & Inspector Button */}
                  <button 
                    onClick={() => {
                      const nextState = !isInspectorActive;
                      setIsInspectorActive(nextState);
                      if (!nextState) {
                        setInspectedElement(null);
                        setIsDrawingMode(false);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${isInspectorActive ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-indigo-400 shadow-lg shadow-indigo-500/25 ring-2 ring-indigo-400/50' : 'bg-[#141414] text-gray-400 hover:text-white border-[#262626] hover:bg-[#222]'}`}
                    title="Physical Brush Tool: Directly edit styles, text, classes or sketch physical annotations with freehand brush"
                  >
                    <Paintbrush className={`w-3.5 h-3.5 ${isInspectorActive ? 'animate-pulse text-white' : 'text-neutral-300'}`} />
                    <span className="font-extrabold tracking-wide">Physical Brush</span>
                    {isInspectorActive && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping ml-0.5" />}
                  </button>
                </div>
                
                {/* Center: Device View Selector Dropdown (showing active device only) & Rotate button */}
                <div className="flex-1 max-w-xl flex items-center gap-2 justify-center">
                  {/* Single Device Dropdown button showing only active device */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowDeviceMenu(!showDeviceMenu)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-[#141414] hover:bg-[#1E1E1E] border border-[#262626] hover:border-[#3a3a3a] rounded-xl text-xs font-bold text-white transition-all cursor-pointer shadow-sm"
                      title="Device preview mode"
                    >
                      {previewDevice === 'pc' && <Monitor className="w-3.5 h-3.5 text-neutral-300" />}
                      {previewDevice === 'tablet' && <Tablet className="w-3.5 h-3.5 text-neutral-300" />}
                      {previewDevice === 'phone' && <Smartphone className="w-3.5 h-3.5 text-neutral-300" />}
                      {previewDevice === 'tv' && <Tv className="w-3.5 h-3.5 text-neutral-300" />}
                      <span>Device ({previewDevice === 'pc' ? 'PC' : previewDevice === 'tablet' ? 'Tablet' : previewDevice === 'phone' ? 'Phone' : 'TV'})</span>
                      <ChevronDown className={`w-3 h-3 text-gray-400 transition-transform duration-200 ${showDeviceMenu ? 'rotate-180' : ''}`} />
                    </button>

                    {showDeviceMenu && (
                      <div 
                        className="absolute left-0 top-full mt-1.5 w-44 bg-[#141414] border border-[#262626] rounded-xl shadow-2xl z-50 p-1 space-y-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => {
                            setPreviewDevice('pc');
                            setShowDeviceMenu(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all text-left ${previewDevice === 'pc' ? 'bg-white text-black' : 'text-gray-300 hover:bg-[#222] hover:text-white'}`}
                        >
                          <Monitor className="w-3.5 h-3.5" />
                          <span>PC / Desktop</span>
                        </button>
                        <button
                          onClick={() => {
                            setPreviewDevice('tablet');
                            setShowDeviceMenu(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all text-left ${previewDevice === 'tablet' ? 'bg-white text-black' : 'text-gray-300 hover:bg-[#222] hover:text-white'}`}
                        >
                          <Tablet className="w-3.5 h-3.5" />
                          <span>Tablet (768px)</span>
                        </button>
                        <button
                          onClick={() => {
                            setPreviewDevice('phone');
                            setShowDeviceMenu(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all text-left ${previewDevice === 'phone' ? 'bg-white text-black' : 'text-gray-300 hover:bg-[#222] hover:text-white'}`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>Phone (375px)</span>
                        </button>
                        <button
                          onClick={() => {
                            setPreviewDevice('tv');
                            setShowDeviceMenu(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all text-left ${previewDevice === 'tv' ? 'bg-white text-black' : 'text-gray-300 hover:bg-[#222] hover:text-white'}`}
                        >
                          <Tv className="w-3.5 h-3.5" />
                          <span>TV (Widescreen)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Rotate Orientation Button */}
                  <button 
                    onClick={() => setIsRotated(!isRotated)}
                    className={`p-1.5 border rounded-xl transition-all cursor-pointer ${isRotated ? 'bg-white text-black border-white shadow' : 'bg-[#141414] border-[#262626] text-gray-400 hover:text-white hover:bg-[#222]'}`}
                    title={`Rotate Orientation (${isRotated ? 'Landscape' : 'Portrait'})`}
                  >
                    <RotateCw className={`w-3.5 h-3.5 transition-transform duration-300 ${isRotated ? 'rotate-90' : ''}`} />
                  </button>

                  {/* Refresh icon button */}
                  <button 
                    onClick={() => setPreviewKey(k => k + 1)}
                    className="p-1.5 bg-[#141414] hover:bg-[#222] border border-[#262626] rounded-xl text-gray-400 hover:text-white transition-colors cursor-pointer"
                    title="Refresh Live Preview"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Right: Open in Browser button & Expand toggle */}
                <div className="flex items-center gap-2 shrink-0">
                  <button 
                    onClick={() => {
                      const blob = new Blob([combinedCode], { type: 'text/html' });
                      const url = URL.createObjectURL(blob);
                      window.open(url, '_blank');
                    }}
                    className="px-3 py-1.5 bg-[#1A1A1A] hover:bg-[#262626] border border-[#333] hover:border-[#444] rounded-lg text-xs font-black uppercase tracking-wider text-white transition-all flex items-center gap-2 cursor-pointer shadow-sm active:scale-95"
                    title="Open live preview in external browser tab"
                  >
                    <span>Open in Browser</span>
                    <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                  </button>

                  <button 
                    onClick={() => setIsPreviewExpanded(!isPreviewExpanded)}
                    className="p-1.5 bg-[#1F1F1F] hover:bg-[#2A2A2A] text-gray-400 hover:text-white border border-[#333] rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                    title={isPreviewExpanded ? "Collapse View" : "Expand Full Screen"}
                  >
                    {isPreviewExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Inspector Banner Notification */}
              {isInspectorActive && (
                <div className="bg-indigo-600 text-white text-xs font-bold py-1.5 px-4 flex items-center justify-between shrink-0 shadow-inner z-20">
                  <div className="flex items-center gap-2">
                    <Paintbrush className="w-4 h-4 animate-bounce" />
                    <span>Paintbrush Inspector Active: Click any element in the preview below to apprehend & inspect it!</span>
                  </div>
                  <button 
                    onClick={() => setIsInspectorActive(false)} 
                    className="px-2 py-0.5 bg-indigo-700 hover:bg-indigo-800 rounded text-[10px] font-black uppercase tracking-wider text-white cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {/* Responsive Device Viewport Container */}
              <div className="flex-1 bg-[#0A0A0A] relative overflow-auto flex items-center justify-center p-4 custom-scrollbar">
                {isSyncing && (
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-4" />
                    <p className="text-sm font-bold text-gray-900 uppercase tracking-widest animate-pulse">Bundling Space...</p>
                  </div>
                )}
                
                <div 
                  className={`transition-all duration-300 bg-white relative shadow-2xl ${
                    previewDevice === 'phone'
                      ? isRotated 
                        ? 'w-[667px] h-[375px] max-w-full rounded-2xl border-4 border-[#1F1F1F]' 
                        : 'w-[375px] h-[667px] max-h-full rounded-2xl border-4 border-[#1F1F1F]'
                      : previewDevice === 'tablet'
                      ? isRotated 
                        ? 'w-[900px] h-[650px] max-w-full rounded-2xl border-4 border-[#1F1F1F]' 
                        : 'w-[768px] h-[880px] max-h-full rounded-2xl border-4 border-[#1F1F1F]'
                      : previewDevice === 'tv'
                      ? 'w-full h-full max-w-[1440px] rounded-xl border border-[#222]'
                      : 'w-full h-full'
                  } ${isInspectorActive ? 'ring-4 ring-indigo-500/80 shadow-indigo-500/20' : ''}`}
                >
                  <iframe
                    ref={previewIframeRef}
                    key={previewKey}
                    srcDoc={combinedCode}
                    className="w-full h-full border-none rounded-lg"
                    title="Preview"
                    sandbox="allow-scripts allow-modals allow-forms allow-popups allow-same-origin"
                  />
                </div>

                {/* Physical Brush Inspector & Canvas Overlay Tool */}
                {(isInspectorActive || inspectedElement || isDrawingMode) && (
                  <PhysicalBrushEditor
                    isBrushActive={isInspectorActive}
                    onToggleBrush={setIsInspectorActive}
                    inspectedElement={inspectedElement}
                    onClearSelection={() => setInspectedElement(null)}
                    onApplyUpdate={handleApplyPhysicalBrushUpdate}
                    onSendAiPrompt={handleBrushAiPrompt}
                    onSendDrawingToAi={handleSendDrawingToAi}
                    isDrawingMode={isDrawingMode}
                    onToggleDrawingMode={setIsDrawingMode}
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden bg-[#0A0A0A]">
              <div className="h-10 border-b border-[#262626] flex items-center px-4 bg-[#0F0F0F] gap-2 select-none">
                <div className="flex items-center gap-2 px-3 py-1 bg-[#1A1A1A] border border-[#333] rounded-t-lg border-b-0 h-full mt-1">
                  <span className="text-[10px] font-bold text-gray-300 font-mono">{files[activeFileIndex]?.name || 'untitled'}</span>
                  <button 
                    onClick={() => setShowPreview(true)}
                    className="p-0.5 hover:bg-[#262626] rounded transition-colors text-gray-500 hover:text-white"
                    title="Switch to Live Preview"
                  >
                    <X className="w-3 h-3 cursor-pointer" />
                  </button>
                </div>

                {/* Editor Header Bar */}
                <div className="flex items-center gap-1.5 ml-2">
                  <button
                    onClick={() => {
                      setShowLogs(!showLogs);
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-mono transition-all flex items-center gap-1 border ${
                      showLogs
                        ? 'bg-neutral-800 text-white border-neutral-600'
                        : 'bg-[#141414] text-gray-400 hover:text-white border-[#262626] hover:bg-[#222]'
                    }`}
                    title="Toggle Web Terminal"
                  >
                    <Terminal className="w-3 h-3" />
                    <span className="text-[10px] font-bold">Terminal</span>
                  </button>
                </div>

                <div className="flex-1" />
                <button 
                  onClick={() => setIsPreviewExpanded(!isPreviewExpanded)}
                  className="p-1.5 hover:bg-[#262626] rounded text-gray-500 hover:text-white transition-colors"
                  title="Toggle Full Width"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
              
              {(() => {
                const currentContent = files[activeFileIndex]?.content || '';
                const currentLines = currentContent.split('\n');
                const totalLines = currentLines.length;
                const gutterWidth = Math.max(52, String(totalLines).length * 9 + 26);

                return (
                  <>
                    <div className="flex-1 flex overflow-hidden relative">
                      {/* Synchronized Line Numbers Gutter */}
                      <div
                        ref={editorLineNumbersRef}
                        style={{ width: `${gutterWidth}px` }}
                        className="bg-[#0F0F0F] border-r border-[#262626] overflow-y-hidden select-none shrink-0"
                      >
                        <div style={{ paddingTop: '16px', paddingBottom: '32px' }} className="flex flex-col">
                          {currentLines.map((_, i) => {
                            const lineNum = i + 1;
                            const isActive = editorCursorLine === lineNum;
                            return (
                              <div
                                key={i}
                                onClick={() => handleJumpToLine(lineNum)}
                                style={{ height: '22px', lineHeight: '22px' }}
                                className={`text-right pr-3 text-[12px] font-mono cursor-pointer transition-colors ${
                                  isActive
                                    ? 'text-white font-bold bg-neutral-800/50'
                                    : 'text-neutral-600 hover:text-neutral-400'
                                }`}
                                title={`Line ${lineNum}`}
                              >
                                {lineNum}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Code Textarea with Exact Line Height and Wrap Disabled for Perfect 1:1 Alignment */}
                      <textarea
                        ref={editorTextareaRef}
                        value={currentContent}
                        onChange={(e) => {
                          const newFiles = [...files];
                          newFiles[activeFileIndex] = { ...newFiles[activeFileIndex], content: e.target.value };
                          setFiles(newFiles);
                          updateEditorCursorPosition();
                        }}
                        onScroll={handleEditorScroll}
                        onKeyDown={handleEditorKeyDown}
                        onKeyUp={updateEditorCursorPosition}
                        onClick={updateEditorCursorPosition}
                        onSelect={updateEditorCursorPosition}
                        wrap="off"
                        style={{
                          lineHeight: '22px',
                          fontSize: '13px',
                          paddingTop: '16px',
                          paddingBottom: '32px',
                          paddingLeft: '16px',
                          paddingRight: '16px',
                          whiteSpace: 'pre',
                          overflowWrap: 'normal',
                          wordBreak: 'normal',
                          tabSize: 2,
                        }}
                        className="flex-1 bg-[#0A0A0A] text-gray-200 font-mono focus:outline-none resize-none custom-scrollbar border-0 m-0"
                        spellCheck={false}
                      />
                    </div>

                    {/* Editor Status Bar */}
                    <div className="h-6 bg-[#0F0F0F] border-t border-[#262626] px-4 flex items-center justify-between text-[10px] font-mono text-neutral-500 select-none">
                      <div className="flex items-center gap-4">
                        <span className="text-neutral-300 font-medium">Ln {editorCursorLine}, Col {editorCursorCol}</span>
                        <span>{totalLines} {totalLines === 1 ? 'line' : 'lines'}</span>
                        <span>{(currentContent.length / 1024).toFixed(1)} KB</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span>Spaces: 2</span>
                        <span>UTF-8</span>
                        <span className="uppercase text-neutral-400">{files[activeFileIndex]?.name.split('.').pop() || 'TXT'}</span>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* Multi-Runtime Terminal Drawer */}
          {showLogs && (
            <div className="absolute bottom-0 left-0 right-0 h-72 bg-[#0D0D0D] border-t border-[#262626] z-40 flex flex-col shadow-2xl">
              {/* Drawer Top Navigation & Tab Switcher */}
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#262626] bg-[#141414] select-none shrink-0">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setTerminalTab('terminal')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 ${
                      terminalTab === 'terminal'
                        ? 'bg-neutral-800 text-white font-bold border border-neutral-700'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5 text-blue-400" />
                    <span>&gt;_ Terminal</span>
                  </button>

                  <button
                    onClick={() => setTerminalTab('console')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 ${
                      terminalTab === 'console'
                        ? 'bg-amber-950/80 text-amber-300 font-bold border border-amber-700/80'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <Code className="w-3.5 h-3.5 text-amber-400" />
                    <span>Web Console</span>
                    {logs.length > 0 && (
                      <span className="text-[9px] px-1 py-0.2 bg-amber-900/80 rounded text-amber-200 font-bold">
                        {logs.length}
                      </span>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (terminalTab === 'console') setLogs([]);
                      else setTerminalHistory([]);
                    }}
                    className="text-[10px] font-bold text-gray-400 hover:text-white uppercase tracking-wider px-2 py-0.5 rounded hover:bg-neutral-800"
                  >
                    Clear
                  </button>
                  <button onClick={() => setShowLogs(false)} className="p-1 rounded text-gray-400 hover:text-white hover:bg-neutral-800">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Tab 1: Interactive CLI Terminal */}
              {terminalTab === 'terminal' && (
                <div className="flex-1 flex flex-col overflow-hidden bg-[#0A0A0A] font-mono text-xs p-3">
                  <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
                    {terminalHistory.map((item, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center gap-2 text-neutral-400">
                          <span className="text-sky-400 font-bold">web@workspace:~$</span>
                          <span className="text-white">{item.command}</span>
                          <span className="text-[10px] text-neutral-600 ml-auto">{item.time}</span>
                        </div>
                        {item.output && (
                          <pre className="text-neutral-300 whitespace-pre-wrap pl-4 border-l border-neutral-800 text-[11px] font-mono">
                            {item.output}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Terminal CLI Command Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleExecuteTerminalCommand(terminalCommand);
                      setTerminalCommand('');
                    }}
                    className="pt-2 border-t border-neutral-800 flex items-center gap-2"
                  >
                    <span className="text-sky-400 font-bold select-none">web@workspace:~$</span>
                    <input
                      type="text"
                      value={terminalCommand}
                      onChange={(e) => setTerminalCommand(e.target.value)}
                      placeholder="Type command: preview, ls, cat <file>, touch <file>, rm <file>, models, clear, help..."
                      className="flex-1 bg-transparent text-white font-mono text-xs focus:outline-none placeholder:text-neutral-600"
                    />
                  </form>
                </div>
              )}

              {/* Tab 2: Web Console Logs */}
              {terminalTab === 'console' && (
                <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-1 custom-scrollbar bg-[#0A0A0A]">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-800 text-[11px] text-neutral-400">
                    <span className="flex items-center gap-2 text-amber-300">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                      Live Web Runtime Console (HTML, CSS, JS)
                    </span>
                    <span>Workspace: {currentSpace?.name || 'Standard Web'}</span>
                  </div>

                  {logs.length === 0 ? (
                    <p className="text-neutral-500 italic">No web logs yet. Switch to Live Preview to see runtime console output.</p>
                  ) : (
                    logs.map((log, i) => (
                      <div key={i} className="flex gap-3">
                        <span className="text-neutral-600 shrink-0 select-none text-[10px]">{log.timestamp}</span>
                        <span className={`font-mono text-[11px] ${
                          log.type === 'error' ? 'text-red-400' : log.type === 'warn' ? 'text-yellow-400' : 'text-neutral-300'
                        }`}>
                          [{log.type.toUpperCase()}] {log.message}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {isGenerating && (
            <div className="absolute inset-0 bg-blue-600/5 pointer-events-none animate-pulse flex flex-col items-center justify-center gap-2 z-30">
              {Object.entries(codingFiles).map(([id, file]) => (
                <div key={id} className="bg-[#1A1A1A] border border-blue-600/30 px-4 py-2 rounded-full flex items-center gap-3 shadow-2xl">
                  <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                  <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">
                    Coding {file}...
                  </span>
                </div>
              ))}
              {activeTasksCount > Object.keys(codingFiles).length && (
                <div className="bg-[#1A1A1A] border border-blue-600/30 px-4 py-2 rounded-full flex items-center gap-3 shadow-2xl">
                  <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                  <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">
                    AI Thinking...
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: Chat */}
        {(!showPreview || !isPreviewExpanded) && currentPage === 'editor' && (
          <div className="w-80 border-l border-[#262626] flex flex-col bg-[#0F0F0F] relative">
          <div className="p-3 border-b border-[#262626] flex items-center justify-between col-span-1 bg-[#0F0F0F]">
            <span className="text-[10px] font-black uppercase tracking-widest text-neutral-400">
              {aiSettings.assistantName}
            </span>
            <div className="flex items-center gap-1.5">
              <button 
                onClick={() => setAiMode('fast')}
                className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase transition-all ${aiMode === 'fast' ? 'bg-white text-black' : 'text-neutral-500 hover:text-white'}`}
              >
                Fast
              </button>
              <button 
                onClick={() => setAiMode('complex')}
                className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase transition-all ${aiMode === 'complex' ? 'bg-white text-black' : 'text-neutral-500 hover:text-white'}`}
              >
                Complex
              </button>
              <button 
                onClick={() => setShowAiSettings(!showAiSettings)}
                className={`p-1 rounded transition-all ${showAiSettings ? 'text-white bg-neutral-800 border border-neutral-700' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'}`}
                title="Personalize AI Coder"
              >
                <Sparkles className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showAiSettings && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-b border-[#262626] bg-[#0A0A0A] p-4 space-y-3 text-xs overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-white flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-white" /> Persona Customizer
                  </span>
                  <button 
                    onClick={() => {
                      const defaults = {
                        assistantName: 'Gear AI',
                        userName: session?.user?.user_metadata?.username || 'developer',
                        tone: 'Precise & Technical',
                        length: 'Concise & Direct',
                        emojiLevel: 'Standard',
                        customRules: ''
                      };
                      setAiSettings(defaults);
                      localStorage.setItem('gear_ai_name', defaults.assistantName);
                      localStorage.setItem('gear_ai_user_name', defaults.userName);
                      localStorage.setItem('gear_ai_tone', defaults.tone);
                      localStorage.setItem('gear_ai_length', defaults.length);
                      localStorage.setItem('gear_ai_emoji', defaults.emojiLevel);
                      localStorage.setItem('gear_ai_rules', defaults.customRules);
                    }}
                    className="text-[9px] font-bold text-gray-500 hover:text-white uppercase tracking-wider transition-colors"
                  >
                    Reset
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase tracking-wider font-bold text-gray-500">AI Name</label>
                    <input 
                      type="text" 
                      value={aiSettings.assistantName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAiSettings(prev => ({ ...prev, assistantName: val }));
                        localStorage.setItem('gear_ai_name', val);
                      }}
                      className="w-full bg-[#111] border border-[#262626] rounded-md px-2 py-1 text-[11px] text-white focus:outline-none focus:border-neutral-500"
                      placeholder="e.g. Gear AI"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase tracking-wider font-bold text-gray-500">Your Name</label>
                    <input 
                      type="text" 
                      value={aiSettings.userName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAiSettings(prev => ({ ...prev, userName: val }));
                        localStorage.setItem('gear_ai_user_name', val);
                      }}
                      className="w-full bg-[#111] border border-[#262626] rounded-md px-2 py-1 text-[11px] text-white focus:outline-none focus:border-neutral-500"
                      placeholder="e.g. Doris"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider font-bold text-gray-500">AI Tone & Attitude</label>
                  <select 
                    value={aiSettings.tone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAiSettings(prev => ({ ...prev, tone: val }));
                      localStorage.setItem('gear_ai_tone', val);
                    }}
                    className="w-full bg-[#111] border border-[#262626] rounded-md px-2 py-1 text-[11px] text-white focus:outline-none focus:border-neutral-500 cursor-pointer"
                  >
                    <option value="Precise & Technical">Precise & Technical (Expert)</option>
                    <option value="Friendly & Encouraging">Friendly & Encouraging</option>
                    <option value="Socratic Coach">Socratic Coach</option>
                    <option value="Witty & Humorous">Witty & Humorous</option>
                    <option value="Snarky Code Critic">Snarky Code Critic</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase tracking-wider font-bold text-gray-500">Response Detail</label>
                    <select 
                      value={aiSettings.length}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAiSettings(prev => ({ ...prev, length: val }));
                        localStorage.setItem('gear_ai_length', val);
                      }}
                      className="w-full bg-[#111] border border-[#262626] rounded-md px-2 py-1 text-[11px] text-white focus:outline-none focus:border-neutral-500 cursor-pointer"
                    >
                      <option value="Concise & Direct">Concise</option>
                      <option value="Detailed & Explanatory">Detailed</option>
                      <option value="Raw code only">Raw Code Only</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase tracking-wider font-bold text-gray-500">Emoji Level</label>
                    <select 
                      value={aiSettings.emojiLevel}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAiSettings(prev => ({ ...prev, emojiLevel: val }));
                        localStorage.setItem('gear_ai_emoji', val);
                      }}
                      className="w-full bg-[#111] border border-[#262626] rounded-md px-2 py-1 text-[11px] text-white focus:outline-none focus:border-neutral-500 cursor-pointer"
                    >
                      <option value="Standard">Standard</option>
                      <option value="✨ Enthusiastic">✨ Enthusiastic</option>
                      <option value="🚫 None">None</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider font-bold text-gray-500">Custom Rules / Instructions</label>
                  <textarea 
                    value={aiSettings.customRules}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAiSettings(prev => ({ ...prev, customRules: val }));
                      localStorage.setItem('gear_ai_rules', val);
                    }}
                    className="w-full bg-[#111] border border-[#262626] rounded-md px-2 py-1 text-[11px] text-white focus:outline-none focus:border-neutral-500 h-12 max-h-24 resize-y custom-scrollbar"
                    placeholder="e.g., Always use Tailwind, write CSS in German tags, etc."
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div 
            ref={chatContainerRef}
            onScroll={handleChatScroll}
            className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar relative"
          >
            {messages.map((message) => {
              const activeCodingFile = codingFiles[message.id];
              return (
                <AiMessageItem
                  key={message.id}
                  message={message}
                  activeCodingFile={activeCodingFile}
                  onApplyCode={handleApplyCode}
                  onOpenFile={handleOpenFile}
                />
              );
            })}
            <div ref={chatEndRef} />

            {showScrollBottom && (
              <button
                type="button"
                onClick={() => {
                  isAtBottomRef.current = true;
                  setShowScrollBottom(false);
                  chatContainerRef.current?.scrollTo({
                    top: chatContainerRef.current.scrollHeight,
                    behavior: 'smooth'
                  });
                }}
                className="sticky bottom-2 ml-auto mr-2 px-3 py-1.5 bg-neutral-800/90 hover:bg-neutral-700 text-white text-[11px] font-mono rounded-full shadow-2xl border border-neutral-700 flex items-center gap-1.5 transition-all z-20 cursor-pointer backdrop-blur-md"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Scroll to bottom</span>
              </button>
            )}
          </div>

          {/* Compact Input Toolbar Section */}
          <div className="p-2 border-t border-[#262626] bg-[#0C0C0C] space-y-1.5 shrink-0">
            {images.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 px-1 py-1 bg-[#141414] border border-[#222] rounded-xl mb-1">
                <div className="flex items-center gap-1 text-[10px] text-neutral-400 font-mono px-1 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Gemini Multimodal Analysis ({images.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative group flex items-center gap-1.5 bg-[#1C1C1C] border border-[#333] pl-1 pr-2 py-0.5 rounded-lg">
                      <img 
                        src={`data:${img.mimeType};base64,${img.data}`} 
                        alt={img.name || "Upload"} 
                        className="w-6 h-6 rounded object-cover border border-[#444]"
                      />
                      <span className="text-[10px] text-neutral-300 max-w-[90px] truncate font-medium">
                        {img.name || `image_${idx + 1}`}
                      </span>
                      <button 
                        onClick={() => setImages(prev => prev.filter((_, i) => i !== idx))}
                        className="text-neutral-500 hover:text-red-400 transition-colors p-0.5 rounded"
                        title="Remove image"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="relative">
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*,.txt,.js,.ts,.tsx,.json,.html,.css,.md" 
                multiple 
                onChange={handleFileUpload} 
              />
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={images.length > 0 ? "Describe changes or press enter to analyze image with Gemini..." : "Imagine..."}
                className="w-full bg-[#161616] border border-[#2A2A2A] rounded-xl px-2.5 py-1.5 pr-8 text-xs text-white focus:outline-none focus:border-neutral-500 transition-all resize-none min-h-[38px] max-h-[85px] custom-scrollbar shadow-inner"
              />
              <button 
                onClick={() => handleSendMessage()}
                disabled={isGenerating || (!inputValue.trim() && images.length === 0)}
                className="absolute right-1.5 bottom-1.5 w-6 h-6 bg-white hover:bg-neutral-200 disabled:opacity-30 text-black rounded-full transition-all shadow-md flex items-center justify-center active:scale-95 cursor-pointer"
                title="Send Prompt (->)"
              >
                <ArrowRight className="w-3 h-3 text-black" />
              </button>
            </div>

            {/* Ultra-compact Sketch Toolbar */}
            <div className="flex items-center justify-between px-0.5 pt-0.5">
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-5 h-5 rounded-full bg-[#161616] hover:bg-[#262626] border border-[#333] text-gray-400 hover:text-white flex items-center justify-center transition-all cursor-pointer" 
                  title="Upload file (+)"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>

                <button 
                  className="w-5 h-5 rounded-full bg-[#161616] hover:bg-[#262626] border border-[#333] text-gray-400 hover:text-white flex items-center justify-center transition-all cursor-pointer" 
                  title="Mic (Voice Input)"
                >
                  <Mic className="w-2.5 h-2.5" />
                </button>

                <button 
                  onClick={() => setStrictCommands(!strictCommands)}
                  className={`px-1.5 py-0.5 rounded-full text-[8px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-1 border cursor-pointer ${
                    strictCommands 
                      ? 'bg-neutral-800 text-white border-neutral-600 shadow-sm' 
                      : 'bg-[#161616] text-neutral-400 hover:text-white border-[#333] hover:bg-[#222]'
                  }`}
                  title="Toggle Strict Commands mode"
                >
                  <span className="font-mono font-black text-white">!</span>
                  <span>Strict Commands</span>
                </button>
              </div>

              {/* Active Model Indicator & Extensions Quick Trigger */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = activeModel === 'ionic' ? 'iconic' : 'ionic';
                    setActiveModel(next);
                    localStorage.setItem('gear_active_model', next);
                  }}
                  id="chat-active-model-pill"
                  className={`px-2.5 py-0.5 border rounded-full text-[8px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm cursor-pointer transition-all ${
                    activeModel === 'ionic'
                      ? 'border-amber-500/60 bg-amber-950/80 text-amber-300 hover:bg-amber-900/80'
                      : 'border-blue-500/60 bg-blue-950/80 text-blue-300 hover:bg-blue-900/80'
                  }`}
                  title={`Click to toggle: ${activeModel === 'ionic' ? 'Ionic (Gemini 3 Flash)' : 'Iconic (Gemini 3.1 Flash Lite / 3.5 Flash Lite fallback)'}`}
                >
                  {activeModel === 'ionic' ? (
                    <>
                      <Zap className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                      <span>IONIC • GEMINI 3 FLASH</span>
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                      <span>ICONIC • GEMINI 3.1 FLASH LITE</span>
                    </>
                  )}
                </button>

                <div
                  className="px-2 py-0.5 border rounded-full text-[8px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm border-emerald-500/40 bg-emerald-950/60 text-emerald-300"
                  title="Gemini AI Secret Key Connected"
                >
                  <Key className="w-2.5 h-2.5" />
                  <span>GEMINI ENGINE ACTIVE</span>
                </div>
              </div>
            </div>
          </div>


        </div>
        )}
      </div>
    </div>
    )}

      <AnimatePresence>
        {showCart && (
        <div className="fixed inset-0 z-[100] flex items-center justify-end p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCart(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-md h-full bg-[#0F0F0F] border-l border-[#262626] shadow-2xl flex flex-col"
          >
            <div className="p-6 border-b border-[#262626] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShoppingCart className="w-5 h-5 text-white" />
                <h3 className="text-lg font-bold text-white">Your Cart</h3>
              </div>
              <button 
                onClick={() => setShowCart(false)}
                className="p-2 hover:bg-[#262626] rounded-lg transition-all"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 bg-[#1A1A1A] rounded-2xl flex items-center justify-center mb-4">
                    <ShoppingCart className="w-8 h-8 text-gray-600" />
                  </div>
                  <p className="text-sm text-gray-400">Your cart is empty</p>
                  <button 
                    onClick={() => setShowCart(false)}
                    className="mt-4 text-xs font-bold text-white hover:underline uppercase tracking-widest"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.domain} className="p-4 bg-[#1A1A1A] border border-[#262626] rounded-xl flex items-center justify-between group">
                    <div>
                      <p className="text-sm font-bold text-white">{item.domain}</p>
                      <p className="text-[10px] text-gray-500 uppercase tracking-widest">1 Year Registration</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="text-sm font-bold text-white">${item.price}</p>
                      <button 
                        onClick={() => handleRemoveFromCart(item.domain)}
                        className="p-2 text-gray-600 hover:text-white transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#262626] bg-[#0A0A0A] space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-400 uppercase tracking-widest">Total</p>
                  <p className="text-xl font-black text-white">
                    ${cart.reduce((sum, item) => sum + parseFloat(item.price), 0).toFixed(2)}
                  </p>
                </div>
                <button 
                  onClick={handleCheckout}
                  disabled={isBuyingDomain}
                  className="w-full py-4 bg-white hover:bg-neutral-200 disabled:opacity-50 text-black font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl"
                >
                  {isBuyingDomain ? <Loader2 className="w-5 h-5 animate-spin text-black" /> : 'Checkout & Connect'}
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {showCreateSpaceModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCreateSpaceModal(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-[#111] border border-[#262626] rounded-2xl p-8 shadow-2xl overflow-hidden"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-neutral-900 border border-neutral-700 rounded-2xl flex items-center justify-center mb-6">
                <Box className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-black text-white mb-2 tracking-tighter">Create New Space</h3>
              <p className="text-sm text-gray-400 mb-8">
                Give your new creation a name and a brief description to get started.
              </p>

              <div className="w-full space-y-4 text-left mb-8">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-black mb-2 ml-1">
                    Space Name
                  </label>
                  <input 
                    type="text"
                    value={newSpaceName}
                    onChange={(e) => setNewSpaceName(e.target.value)}
                    className="w-full bg-[#1A1A1A] border border-[#262626] rounded-xl py-4 px-5 text-sm text-white focus:outline-none focus:border-neutral-500 transition-all"
                    placeholder="e.g. My Awesome App"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-black mb-2 ml-1">
                    Description (Optional)
                  </label>
                  <textarea 
                    value={newSpaceDescription}
                    onChange={(e) => setNewSpaceDescription(e.target.value)}
                    className="w-full bg-[#1A1A1A] border border-[#262626] rounded-xl py-4 px-5 text-sm text-white focus:outline-none focus:border-neutral-500 transition-all resize-none h-24"
                    placeholder="What are you building?"
                  />
                </div>
              </div>
              
              <div className="w-full flex gap-3">
                <button 
                  onClick={() => setShowCreateSpaceModal(false)}
                  className="flex-1 py-4 bg-transparent hover:bg-[#1A1A1A] text-gray-400 hover:text-white font-bold rounded-xl transition-all border border-[#262626]"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleCreateSpace}
                  disabled={!newSpaceName.trim()}
                  className="flex-1 py-4 bg-white hover:bg-neutral-200 disabled:opacity-50 text-black font-bold rounded-xl transition-all shadow-xl"
                >
                  Create Space
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {isLeftMenuOpen && (
        <div className="fixed inset-0 z-[100] flex">
          {/* Overlay background */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsLeftMenuOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm z-30"
          />
          
          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.25 }}
            className="relative w-72 h-full bg-[#0F0F0F] border-r border-[#262626] p-6 flex flex-col z-40 shadow-2xl"
          >
            {/* Drawer Title & Close Button */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#262626]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-white rounded flex items-center justify-center">
                  <Code className="w-4 h-4 text-black" />
                </div>
                <span className="font-black text-xs tracking-tighter uppercase text-white">Gear Studio Map</span>
              </div>
              <button 
                onClick={() => setIsLeftMenuOpen(false)}
                className="p-1 hover:bg-[#1A1A1A] rounded-lg transition-colors text-gray-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Options */}
            <div className="flex-1 overflow-y-auto space-y-2.5 custom-scrollbar pr-1 pt-2">
              <button 
                onClick={() => {
                  setCurrentPage('overview');
                  setIsLeftMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currentPage === 'overview' ? 'bg-white text-black border-white shadow-lg' : 'bg-[#141414] text-gray-300 border-[#262626] hover:bg-[#1C1C1C] hover:text-white hover:border-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <Zap className={`w-4 h-4 ${currentPage === 'overview' ? 'text-black' : 'text-neutral-300'}`} />
                  <span>BUILD FASTER</span>
                </div>
                <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold ${currentPage === 'overview' ? 'bg-black text-white' : 'bg-neutral-800 text-neutral-300'}`}>PRO</span>
              </button>

              <button 
                onClick={() => {
                  setCurrentPage('projects');
                  setIsLeftMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currentPage === 'projects' || currentPage === 'spaces' ? 'bg-white text-black border-white shadow-lg' : 'bg-[#141414] text-gray-300 border-[#262626] hover:bg-[#1C1C1C] hover:text-white hover:border-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <Box className={`w-4 h-4 ${currentPage === 'projects' || currentPage === 'spaces' ? 'text-black' : 'text-neutral-300'}`} />
                  <span>SPACES</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${currentPage === 'projects' || currentPage === 'spaces' ? 'bg-black text-white' : 'bg-neutral-800 text-neutral-300'}`}>{spaces.length}</span>
              </button>

              <button 
                onClick={() => {
                  setCurrentPage('market');
                  setIsLeftMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currentPage === 'market' ? 'bg-white text-black border-white shadow-lg' : 'bg-[#141414] text-gray-300 border-[#262626] hover:bg-[#1C1C1C] hover:text-white hover:border-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <ShoppingCart className={`w-4 h-4 ${currentPage === 'market' ? 'text-black' : 'text-neutral-300'}`} />
                  <span>MARKET</span>
                </div>
              </button>

              <button 
                onClick={() => {
                  setCurrentPage('teams');
                  setIsLeftMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currentPage === 'teams' ? 'bg-white text-black border-white shadow-lg' : 'bg-[#141414] text-gray-300 border-[#262626] hover:bg-[#1C1C1C] hover:text-white hover:border-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <Users className={`w-4 h-4 ${currentPage === 'teams' ? 'text-black' : 'text-neutral-300'}`} />
                  <span>TEAMS</span>
                </div>
              </button>

              <button 
                onClick={() => {
                  setCurrentPage('pricing');
                  setIsLeftMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currentPage === 'pricing' ? 'bg-white text-black border-white shadow-lg' : 'bg-[#141414] text-gray-300 border-[#262626] hover:bg-[#1C1C1C] hover:text-white hover:border-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <Sliders className={`w-4 h-4 ${currentPage === 'pricing' ? 'text-black' : 'text-neutral-300'}`} />
                  <span>PRICING</span>
                </div>
              </button>

              <button 
                onClick={() => {
                  setCurrentPage('account');
                  setIsLeftMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currentPage === 'account' ? 'bg-white text-black border-white shadow-lg' : 'bg-[#141414] text-gray-300 border-[#262626] hover:bg-[#1C1C1C] hover:text-white hover:border-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <User className={`w-4 h-4 ${currentPage === 'account' ? 'text-black' : 'text-neutral-300'}`} />
                  <span>ACCOUNT</span>
                </div>
              </button>

              <button 
                onClick={() => {
                  setCurrentPage('integrations');
                  setIsLeftMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currentPage === 'integrations' ? 'bg-white text-black border-white shadow-lg' : 'bg-[#141414] text-gray-300 border-[#262626] hover:bg-[#1C1C1C] hover:text-white hover:border-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <PluginIcon className={`w-4 h-4 ${currentPage === 'integrations' ? 'text-black' : 'text-neutral-300'}`} />
                  <span>CONNECTION</span>
                </div>
              </button>

              <button 
                onClick={() => {
                  setCurrentPage('settings');
                  setIsLeftMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currentPage === 'settings' ? 'bg-white text-black border-white shadow-lg' : 'bg-[#141414] text-gray-300 border-[#262626] hover:bg-[#1C1C1C] hover:text-white hover:border-gray-700'}`}
              >
                <div className="flex items-center gap-3">
                  <Settings className={`w-4 h-4 ${currentPage === 'settings' ? 'text-black' : 'text-neutral-300'}`} />
                  <span>SETTINGS</span>
                </div>
              </button>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-[#262626] space-y-2">
              <button 
                onClick={async () => {
                  setIsLeftMenuOpen(false);
                  await handleLogout();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {showDeployModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDeployModal(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-sm bg-[#111] border border-[#262626] rounded-2xl p-6 shadow-2xl overflow-hidden"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-neutral-900 border border-neutral-700 rounded-xl flex items-center justify-center mb-4">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Deploy Space</h3>
              <p className="text-sm text-gray-400 mb-6">
                Ready to take your space live? We'll deploy your code to Render and provide you with a public URL.
              </p>

              <div className="w-full mb-6 text-left">
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2 ml-1">
                  Space Subdomain
                </label>
                <div className="relative">
                  <input 
                    type="text"
                    value={deploymentName}
                    onChange={(e) => setDeploymentName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    className="w-full bg-[#1A1A1A] border border-[#262626] rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-neutral-500 transition-all pr-24"
                    placeholder="space-name"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-gray-500 font-medium">
                    .vercel.app
                  </div>
                </div>
                <p className="mt-2 text-[9px] text-gray-500 px-1">
                  Lowercase, numbers, and hyphens only.
                </p>
              </div>
              
              <div className="w-full space-y-3">
                <button 
                  onClick={handleDeploy}
                  disabled={isDeploying || files.length === 0}
                  className="w-full py-3 bg-white hover:bg-neutral-200 disabled:opacity-50 text-black font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  {isDeploying ? <Loader2 className="w-4 h-4 animate-spin text-black" /> : 'Confirm Deployment'}
                </button>
                <button 
                  onClick={() => setShowDeployModal(false)}
                  className="w-full py-3 bg-transparent hover:bg-[#1A1A1A] text-gray-400 hover:text-white font-medium rounded-xl transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {/* Help Modal */}
    <AnimatePresence>
      {showHelpModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowHelpModal(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-md bg-[#111] border border-[#262626] rounded-2xl p-6 shadow-2xl overflow-hidden z-10"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#222]">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-white" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Help & Keyboard Shortcuts</h3>
              </div>
              <button onClick={() => setShowHelpModal(false)} className="text-gray-400 hover:text-white p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-4 space-y-3 text-xs text-gray-300">
              <div className="flex items-center justify-between p-2 bg-[#1A1A1A] rounded-lg border border-[#262626]">
                <span className="font-medium text-gray-400">&gt;_ Terminal / Logs</span>
                <kbd className="px-2 py-0.5 bg-[#262626] rounded text-[10px] font-mono text-white">Toggle Icon</kbd>
              </div>
              <div className="flex items-center justify-between p-2 bg-[#1A1A1A] rounded-lg border border-[#262626]">
                <span className="font-medium text-gray-400">&lt;/&gt; Code View</span>
                <kbd className="px-2 py-0.5 bg-[#262626] rounded text-[10px] font-mono text-white">Editor Mode</kbd>
              </div>
              <div className="flex items-center justify-between p-2 bg-[#1A1A1A] rounded-lg border border-[#262626]">
                <span className="font-medium text-gray-400">▶ Live Preview</span>
                <kbd className="px-2 py-0.5 bg-[#262626] rounded text-[10px] font-mono text-white">Preview Mode</kbd>
              </div>
              <div className="flex items-center justify-between p-2 bg-[#1A1A1A] rounded-lg border border-[#262626]">
                <span className="font-medium text-gray-400">! Strict Commands</span>
                <kbd className="px-2 py-0.5 bg-[#262626] rounded text-[10px] font-mono text-white">Strict AI Enforcement</kbd>
              </div>
              <div className="flex items-center justify-between p-2 bg-[#1A1A1A] rounded-lg border border-[#262626]">
                <span className="font-medium text-gray-400">Secrets / .env</span>
                <kbd className="px-2 py-0.5 bg-[#262626] rounded text-[10px] font-mono text-white">Key Icon</kbd>
              </div>
            </div>
            <button 
              onClick={() => setShowHelpModal(false)}
              className="w-full py-2.5 bg-white hover:bg-neutral-200 text-black text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md"
            >
              Close
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {/* Versions Modal */}
    <AnimatePresence>
      {showVersionsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowVersionsModal(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-lg bg-[#0F0F0F] border border-[#262626] rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[85vh]"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#222] bg-[#141414] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-700 flex items-center justify-center text-white">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Versions & Snapshots
                    <span className="px-2 py-0.5 bg-white text-black font-mono text-[9px] font-black rounded-full">
                      v{spaceVersions[0]?.versionNumber || 31} ACTIVE
                    </span>
                  </h3>
                  <p className="text-[11px] text-neutral-400 font-mono">
                    {currentSpace.name} • {spaceVersions.length} recorded versions
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setShowVersionsModal(false)} 
                className="text-neutral-400 hover:text-white p-1.5 rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Create Checkpoint Bar */}
            <div className="p-4 border-b border-[#222] bg-[#0A0A0A]">
              <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block mb-1.5">
                Create Version Checkpoint
              </label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={newSnapshotLabel}
                  onChange={(e) => setNewSnapshotLabel(e.target.value)}
                  placeholder="e.g. Added responsive layout and auth flow"
                  className="flex-1 bg-[#141414] border border-[#2A2A2A] rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors"
                />
                <button
                  onClick={() => {
                    const nextNum = (spaceVersions[0]?.versionNumber || 31) + 1;
                    const newVer = {
                      id: `v${nextNum}`,
                      versionNumber: nextNum,
                      label: newSnapshotLabel.trim() || `Manual Snapshot v${nextNum}`,
                      timestamp: 'Just now',
                      filesCount: files.length,
                      author: 'You',
                      filesSnapshot: JSON.parse(JSON.stringify(files))
                    };
                    setSpaceVersions([newVer, ...spaceVersions]);
                    setNewSnapshotLabel('');
                  }}
                  className="px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-bold rounded-xl transition-all shadow cursor-pointer shrink-0"
                >
                  Snapshot
                </button>
              </div>
            </div>

            {/* Versions List */}
            <div className="p-4 space-y-2.5 overflow-y-auto flex-1 custom-scrollbar">
              {spaceVersions.map((ver, idx) => (
                <div 
                  key={ver.id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    idx === 0 
                      ? 'bg-neutral-900/60 border-neutral-700 shadow-sm' 
                      : 'bg-[#121212] border-[#222] hover:border-[#333]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white bg-black px-2 py-0.5 rounded border border-neutral-800">
                          v{ver.versionNumber}
                        </span>
                        <span className="text-xs font-semibold text-neutral-200">{ver.label}</span>
                        {idx === 0 && (
                          <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 px-1.5 py-0.5 rounded">
                            CURRENT
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-neutral-400 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-neutral-500" />
                          {ver.timestamp}
                        </span>
                        <span>•</span>
                        <span>{ver.filesCount} Files</span>
                        <span>•</span>
                        <span>By {ver.author}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {idx !== 0 && (
                        <button
                          onClick={() => {
                            if (ver.filesSnapshot && ver.filesSnapshot.length > 0) {
                              setFiles(ver.filesSnapshot);
                            }
                            // Move restored version to top
                            const updated = [
                              {
                                ...ver,
                                label: `Restored from v${ver.versionNumber}: ${ver.label}`,
                                timestamp: 'Just now',
                                author: 'You'
                              },
                              ...spaceVersions.filter(v => v.id !== ver.id)
                            ];
                            setSpaceVersions(updated);
                            setShowVersionsModal(false);
                          }}
                          className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 hover:text-white rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer"
                          title="Restore files to this version"
                        >
                          Restore
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setShowVersionsModal(false);
                          setShowTeamPushNotice(true);
                        }}
                        className="px-2.5 py-1 bg-white hover:bg-neutral-200 text-black rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer"
                        title="Push this version to team"
                      >
                        Push
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#222] bg-[#141414] flex items-center justify-between">
              <span className="text-[11px] font-mono text-neutral-400">
                Auto-saved locally and synchronized
              </span>
              <button 
                onClick={() => {
                  setShowVersionsModal(false);
                  setShowTeamPushNotice(true);
                }}
                className="px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-bold rounded-xl transition-all shadow cursor-pointer flex items-center gap-2"
              >
                <Users className="w-3.5 h-3.5 text-black" />
                <span>Push Current to Team</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {/* Push to Team Modal */}
    <AnimatePresence>
      {showTeamPushNotice && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!isPushingToTeam) setShowTeamPushNotice(false);
            }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-md bg-[#0F0F0F] border border-[#262626] rounded-2xl p-6 shadow-2xl z-10 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#222]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-white text-black rounded-xl flex items-center justify-center shadow-md">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">Push to Team Space</h3>
                  <p className="text-[10px] text-neutral-400 font-mono">Organization Workspace Sync</p>
                </div>
              </div>
              <button 
                onClick={() => setShowTeamPushNotice(false)} 
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {teamPushSuccess ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center mx-auto shadow-xl">
                  <Check className="w-6 h-6 stroke-[3]" />
                </div>
                <h4 className="text-sm font-bold text-white">Successfully Pushed to Team!</h4>
                <p className="text-xs text-neutral-400 font-mono">
                  All workspace files, version v{spaceVersions[0]?.versionNumber || 31}, and environment variables are live for team collaborators.
                </p>
                <button
                  onClick={() => {
                    setTeamPushSuccess(false);
                    setShowTeamPushNotice(false);
                  }}
                  className="w-full py-2.5 bg-white hover:bg-neutral-200 text-black text-xs font-bold rounded-xl transition-all cursor-pointer mt-4"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                {/* Space & Version Summary */}
                <div className="p-3 bg-[#141414] border border-[#262626] rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between text-neutral-300">
                    <span className="text-neutral-400 font-mono text-[11px]">Space</span>
                    <span className="font-bold text-white">{currentSpace.name}</span>
                  </div>
                  <div className="flex items-center justify-between text-neutral-300">
                    <span className="text-neutral-400 font-mono text-[11px]">Active Version</span>
                    <span className="font-mono bg-black px-2 py-0.5 rounded border border-neutral-800 text-white text-[10px]">
                      v{spaceVersions[0]?.versionNumber || 31}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-neutral-300">
                    <span className="text-neutral-400 font-mono text-[11px]">Files Synced</span>
                    <span className="font-mono text-neutral-200 text-[11px]">{files.length} code files</span>
                  </div>
                </div>

                {/* Commit/Sync Message */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block">
                    Sync Note / Commit Message
                  </label>
                  <input
                    type="text"
                    value={teamPushCommitMsg}
                    onChange={(e) => setTeamPushCommitMsg(e.target.value)}
                    placeholder="Describe what changed in this version..."
                    className="w-full bg-[#141414] border border-[#2A2A2A] rounded-xl px-3 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors"
                  />
                </div>

                {/* Actions */}
                <div className="space-y-2 pt-2">
                  <button 
                    disabled={isPushingToTeam}
                    onClick={async () => {
                      setIsPushingToTeam(true);
                      // Perform Supabase sync if user logged in
                      if (session?.user?.id) {
                        await syncSpaceToSupabase(currentSpace, files, messages);
                      }
                      setTimeout(() => {
                        setIsPushingToTeam(false);
                        setTeamPushSuccess(true);
                      }, 900);
                    }}
                    className="w-full py-3 bg-white hover:bg-neutral-200 text-black text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isPushingToTeam ? (
                      <>
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                          className="w-4 h-4 border-2 border-black border-t-transparent rounded-full"
                        />
                        <span>Pushing to Team...</span>
                      </>
                    ) : (
                      <>
                        <Users className="w-3.5 h-3.5 text-black" />
                        <span>Confirm Push to Team</span>
                      </>
                    )}
                  </button>
                  <button 
                    disabled={isPushingToTeam}
                    onClick={() => setShowTeamPushNotice(false)}
                    className="w-full py-2.5 bg-transparent hover:bg-[#1A1A1A] text-neutral-400 hover:text-white text-xs font-medium rounded-xl transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
      {/* PWA 5-second Install Notification Popup */}
      <InstallPopupNotification />

      {/* GitHub Push & Update Modal */}
      <GitHubPushModal
        isOpen={showGitHubModal}
        onClose={() => setShowGitHubModal(false)}
        spaceId={currentSpace?.id || '0'}
        spaceName={currentSpace?.name || 'Untitled Space'}
        files={files}
        onRepoLinked={(info) => setLinkedRepoInfo(info)}
      />
    </>
  );
}

