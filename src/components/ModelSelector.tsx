import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check, Sparkles, Eye } from 'lucide-react';
import { AIModel } from '../types';
import { AI_MODELS, AI_MODEL_LIST } from '../data/extensions';

interface ModelSelectorProps {
  activeModel: AIModel;
  onSelectModel: (model: AIModel) => void;
  direction?: 'up' | 'down';
  variant?: 'toolbar' | 'pill';
  align?: 'left' | 'right';
}

export default function ModelSelector({
  activeModel,
  onSelectModel,
  direction = 'down',
  variant = 'toolbar',
  align = 'right',
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const current = AI_MODELS[activeModel] || AI_MODEL_LIST[0];

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (id: AIModel) => {
    onSelectModel(id);
    setIsOpen(false);
  };

  const popoverPosition = direction === 'up' ? 'bottom-full mb-2' : 'top-full mt-2';
  const popoverAlign = align === 'left' ? 'left-0' : 'right-0';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        title={`${current.name} — ${current.tagline}. Click to choose a model.`}
        style={{
          backgroundColor: current.accentBg,
          borderColor: current.accentBorder,
          color: current.color,
        }}
        className={
          variant === 'toolbar'
            ? 'px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 border cursor-pointer hover:brightness-110'
            : 'px-2.5 py-1 border rounded-full text-[10px] font-bold tracking-wide flex items-center gap-1.5 shadow-sm cursor-pointer transition-all hover:brightness-110'
        }
      >
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: current.color }}
        />
        <span className="truncate max-w-[140px] whitespace-nowrap">{current.name}</span>
        <ChevronDown
          className={`w-3 h-3 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Choose AI model"
          className={`absolute ${popoverPosition} ${popoverAlign} z-[120] w-72 sm:w-80 bg-[#0d0d0d] border border-neutral-800 rounded-2xl shadow-2xl shadow-black/80 p-1.5 backdrop-blur-xl`}
        >
          <div className="px-2.5 py-1.5 border-b border-neutral-800/80 mb-1 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-neutral-400" />
              Choose Model
            </span>
            <span className="text-[10px] text-neutral-500">{AI_MODEL_LIST.length} models</span>
          </div>

          <div className="max-h-96 overflow-y-auto space-y-2 py-0.5">
            {(
              [
                { label: 'Felo', provider: 'felo' },
                { label: 'Gemini', provider: 'gemini' },
                { label: 'Groq', provider: 'groq' },
                { label: 'More Models', provider: 'openrouter' },
              ] as const
            ).map((group) => {
              const items = AI_MODEL_LIST.filter((m) => (m.provider || 'openrouter') === group.provider);
              if (items.length === 0) return null;
              return (
                <div key={group.provider} className="space-y-0.5">
                  <div className="px-2.5 pt-1 pb-0.5 text-[9.5px] font-bold uppercase tracking-wider text-neutral-500">
                    {group.label}
                  </div>
                  {items.map((model) => {
                    const isSelected = model.id === activeModel;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(model.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-xl transition-all flex items-start gap-2.5 cursor-pointer border ${
                          isSelected
                            ? 'bg-neutral-900 border-neutral-700'
                            : 'bg-transparent border-transparent hover:bg-neutral-900/70'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                          style={{ backgroundColor: model.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">
                              {model.name}
                            </span>
                            {model.supportsVision && (
                              <Eye className="w-3 h-3 text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-neutral-400 leading-snug mt-0.5">
                            {model.tagline}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-white shrink-0 mt-1" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
