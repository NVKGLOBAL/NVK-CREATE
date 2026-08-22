import React, { useState } from 'react';
import { PROMPT_PRESETS, PromptPreset } from '../data/presets';
import { Sparkles, Plus, Check, Search, Filter } from 'lucide-react';

interface PromptPresetsModalProps {
  onSelectPreset: (preset: PromptPreset, mode: 'replace' | 'append') => void;
  onSelectStyle?: (style: string) => void;
  currentPrompt: string;
}

export default function PromptPresetsModal({
  onSelectPreset,
  onSelectStyle,
  currentPrompt
}: PromptPresetsModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [appliedPresetId, setAppliedPresetId] = useState<string | null>(null);

  const categories = ['All', ...Array.from(new Set(PROMPT_PRESETS.map((p) => p.category)))];

  const filteredPresets = PROMPT_PRESETS.filter((preset) => {
    const matchesCategory = selectedCategory === 'All' || preset.category === selectedCategory;
    const matchesSearch =
      preset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      preset.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      preset.promptSnippet.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleApply = (preset: PromptPreset, mode: 'replace' | 'append') => {
    onSelectPreset(preset, mode);
    if (preset.recommendedStyle && onSelectStyle) {
      onSelectStyle(preset.recommendedStyle);
    }
    setAppliedPresetId(preset.id);
    setTimeout(() => {
      setAppliedPresetId(null);
    }, 1500);
  };

  return (
    <div>
      {/* Quick Access Presets Bar & Trigger */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest text-white/50 font-semibold flex items-center gap-1.5">
            <Sparkles size={13} className="text-yellow-400" /> Prompt Presets
          </span>
          <button
            onClick={() => setIsOpen(true)}
            className="text-xs text-white/80 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 rounded-lg px-2.5 py-1 transition-all flex items-center gap-1 font-mono"
          >
            <span>Browse Library ({PROMPT_PRESETS.length})</span>
          </button>
        </div>

        {/* Horizontal Scroll Pill Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {PROMPT_PRESETS.slice(0, 6).map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleApply(preset, currentPrompt.trim() ? 'append' : 'replace')}
              title={preset.description}
              className="whitespace-nowrap px-3 py-1.5 bg-white/5 hover:bg-white/15 border border-white/10 hover:border-white/30 rounded-xl text-xs font-medium text-white/80 hover:text-white transition-all flex items-center gap-1.5 group shrink-0"
            >
              <span>{preset.name}</span>
              {appliedPresetId === preset.id ? (
                <Check size={12} className="text-green-400" />
              ) : (
                <Plus size={12} className="text-white/40 group-hover:text-white transition-colors" />
              )}
            </button>
          ))}
          <button
            onClick={() => setIsOpen(true)}
            className="whitespace-nowrap px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-mono text-white/90 hover:text-white transition-all shrink-0"
          >
            + More...
          </button>
        </div>
      </div>

      {/* Modal Library Viewer */}
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div
            className="w-full max-w-3xl bg-neutral-900 border border-white/15 rounded-2xl flex flex-col max-h-[85vh] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
              <div>
                <h3 className="text-xl font-light tracking-tight text-white flex items-center gap-2">
                  <Sparkles size={18} className="text-yellow-400" />
                  Preset Library
                </h3>
                <p className="text-xs text-white/50 mt-1">
                  Inject expertly engineered styles and prompt modifiers directly into your creation pipeline.
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-all text-sm font-mono"
              >
                ✕
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="p-4 border-b border-white/10 flex flex-col sm:flex-row gap-3 bg-black/30">
              {/* Search */}
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  placeholder="Search presets by keyword or style..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-white/40 focus:outline-none focus:border-white/30"
                />
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                <Filter size={12} className="text-white/40 shrink-0 mr-1 hidden sm:block" />
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-mono transition-all shrink-0 ${
                      selectedCategory === cat
                        ? 'bg-white text-black font-semibold'
                        : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Presets List Grid */}
            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[50vh]">
              {filteredPresets.length === 0 ? (
                <div className="col-span-full py-12 text-center text-white/40 font-mono text-xs">
                  No presets matching "{searchQuery}" in {selectedCategory}.
                </div>
              ) : (
                filteredPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/25 transition-all flex flex-col justify-between gap-3 group hover:bg-white/[0.06]"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-sm text-white group-hover:text-yellow-200 transition-colors">
                          {preset.name}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/10 text-white/70 border border-white/10">
                          {preset.category}
                        </span>
                      </div>
                      <p className="text-xs text-white/60 leading-relaxed mb-3">
                        {preset.description}
                      </p>
                      <div className="bg-black/50 p-2.5 rounded-lg border border-white/5 text-[11px] font-mono text-white/70 line-clamp-2">
                        "{preset.promptSnippet}"
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      {preset.recommendedStyle ? (
                        <span className="text-[11px] text-white/40 font-mono">
                          Style: <span className="text-white/70">{preset.recommendedStyle}</span>
                        </span>
                      ) : <span />}

                      <div className="flex items-center gap-2">
                        {currentPrompt.trim() && (
                          <button
                            onClick={() => handleApply(preset, 'append')}
                            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 border border-white/15 rounded-lg text-xs font-mono text-white transition-all flex items-center gap-1"
                            title="Append preset to current prompt"
                          >
                            <Plus size={12} /> Append
                          </button>
                        )}
                        <button
                          onClick={() => handleApply(preset, 'replace')}
                          className="px-3 py-1 bg-white hover:bg-gray-200 text-black font-semibold rounded-lg text-xs transition-all flex items-center gap-1"
                          title="Replace entire prompt with preset"
                        >
                          {appliedPresetId === preset.id ? (
                            <>
                              <Check size={12} className="text-green-700" /> Applied
                            </>
                          ) : (
                            'Inject'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-white/10 bg-black/40 flex items-center justify-between text-xs text-white/40 font-mono">
              <span>Tip: "Inject" replaces the prompt, "Append" combines it with existing text.</span>
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
