import { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import CreationOrb from './components/CreationOrb';
import HistoryPanel from './components/HistoryPanel';
import WatermarkedImage from './components/WatermarkedImage';
import PromptPresetsModal from './components/PromptPresetsModal';
import { engine, EngineState, EngineConfig, ExecutionMode } from './lib/engine';
import { saveGeneration } from './lib/db';
import { enhancePrompt } from './lib/promptEnhancer';
import { PromptPreset } from './data/presets';
import { Settings, Image as ImageIcon, Zap, History as HistoryIcon, Cpu, Cloud, Sparkles, ShieldCheck } from 'lucide-react';

const STYLES = [
  "NVK Future", "Cinematic", "Realistic", "Product Render", 
  "Architecture", "Automotive", "Fashion", "Sci-Fi", "Fantasy"
];

const RESOLUTIONS = ["512x512", "768x768", "1024x1024"];

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState(STYLES[0]);
  const [resolution, setResolution] = useState(RESOLUTIONS[0]);
  const [mode, setMode] = useState<ExecutionMode>('auto');
  const [hardwareInfo, setHardwareInfo] = useState<{ summary: string; adapterName: string; hasWebGPU: boolean }>({
    summary: "Checking hardware...",
    adapterName: "Scanning WebGPU...",
    hasWebGPU: false
  });
  
  const [engineState, setEngineState] = useState<EngineState>({
    status: 'idle',
    progress: 0,
    message: ''
  });
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [activePipelineSource, setActivePipelineSource] = useState<string | null>(null);
  const [refreshHistoryTrigger, setRefreshHistoryTrigger] = useState(0);

  useEffect(() => {
    engine.checkHardwareCapability().then(setHardwareInfo);
  }, []);

  const handleSelectPreset = (preset: PromptPreset, mode: 'replace' | 'append') => {
    if (mode === 'replace' || !prompt.trim()) {
      setPrompt(preset.promptSnippet);
    } else {
      setPrompt(prev => `${prev.trim()}, ${preset.promptSnippet}`);
    }
  };

  const handleCreate = async () => {
    if (!prompt.trim()) return;
    
    setGeneratedImage(null);
    setActivePipelineSource(null);
    const config: EngineConfig = { resolution, style, mode };
    
    try {
      const imageUrl = await engine.generateImage(prompt, config, (state) => {
        setEngineState({ ...state });
        if (state.activeMode) {
          setActivePipelineSource(
            state.activeMode === 'local_webgpu' ? 'Local On-Device WebGPU (100% Client-Side)' : 'Cloud Neural Diffusion'
          );
        }
      });
      
      setEngineState({ status: 'success', progress: 100, message: 'Generation Complete' });
      setGeneratedImage(imageUrl);
      
      await saveGeneration({
        id: Date.now().toString(),
        prompt,
        enhancedPrompt: enhancePrompt(prompt, style),
        style,
        resolution,
        model: mode === 'local' ? 'mlc-stable-diffusion-v1-5-webgpu' : 'neural-diffusion-v1',
        date: Date.now(),
        imageUrl
      });
      
      setRefreshHistoryTrigger(prev => prev + 1);
      
    } catch (err: any) {
      setEngineState({ 
        status: 'error', 
        progress: 0, 
        message: err?.message || 'Inference failed.' 
      });
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-white/30 selection:text-white">
      {/* Top Navigation */}
      <nav className="fixed top-0 left-0 right-0 h-16 border-b border-white/10 bg-black/70 backdrop-blur-md z-50 flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
            <span className="text-black font-bold text-xs">NVK</span>
          </div>
          <span className="font-semibold tracking-widest text-sm uppercase">Create™</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-white/70">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
            <div className={`w-2 h-2 rounded-full ${hardwareInfo.hasWebGPU ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span>{hardwareInfo.adapterName}</span>
          </div>

          <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-lg border border-white/15">
            <button
              onClick={() => setMode('auto')}
              className={`px-2.5 py-1 rounded text-xs transition-all ${mode === 'auto' ? 'bg-white text-black font-semibold' : 'text-white/60 hover:text-white'}`}
              title="Automatic: Attempts local WebGPU first, auto-recovering if VRAM is exceeded"
            >
              Auto
            </button>
            <button
              onClick={() => setMode('local')}
              className={`px-2.5 py-1 rounded text-xs transition-all flex items-center gap-1 ${mode === 'local' ? 'bg-emerald-500 text-black font-semibold' : 'text-white/60 hover:text-white'}`}
              title="100% Local In-Browser WebGPU (Zero API calls, on-device compute)"
            >
              <Cpu size={12} /> Local WebGPU
            </button>
            <button
              onClick={() => setMode('cloud')}
              className={`px-2.5 py-1 rounded text-xs transition-all flex items-center gap-1 ${mode === 'cloud' ? 'bg-sky-400 text-black font-semibold' : 'text-white/60 hover:text-white'}`}
              title="High-Speed Cloud Neural Diffusion"
            >
              <Cloud size={12} /> Cloud
            </button>
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-20 px-6 max-w-7xl mx-auto flex flex-col gap-12">
        
        {/* Creation Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left: Orb or Result */}
          <div className="relative aspect-square w-full max-w-lg mx-auto bg-white/5 rounded-3xl overflow-hidden border border-white/10 flex items-center justify-center shadow-2xl">
            {generatedImage ? (
              <div className="relative w-full h-full">
                <WatermarkedImage src={generatedImage} className="w-full h-full rounded-none border-none" />
                {activePipelineSource && (
                  <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-mono border border-white/20 text-white/90 flex items-center gap-1.5">
                    <ShieldCheck size={13} className="text-emerald-400" />
                    <span>{activePipelineSource}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="absolute inset-0">
                <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 1.5]} gl={{ antialias: false }}>
                  <CreationOrb 
                    isGenerating={engineState.status === 'loading_model' || engineState.status === 'generating'} 
                    progress={engineState.progress} 
                  />
                </Canvas>
                
                {/* Overlay Progress */}
                {engineState.status !== 'idle' && engineState.status !== 'success' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-end pb-12 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                    <p className="text-xs font-mono text-white/90 mb-3 text-center px-6">{engineState.message}</p>
                    <div className="w-64 h-1.5 bg-white/20 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-400 transition-all duration-300 ease-out"
                        style={{ width: `${engineState.progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Controls */}
          <div className="flex flex-col gap-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/70 mb-3">
                <Sparkles size={13} className="text-amber-400" />
                <span>Private & Sovereign AI Synthesis</span>
              </div>
              <h1 className="text-4xl lg:text-5xl font-light tracking-tight mb-4">
                Your Imagination.<br />
                <span className="font-semibold">Your Control.</span>
              </h1>
              <p className="text-white/50 font-light max-w-md leading-relaxed text-sm">
                Generate high-definition AI imagery directly in your browser using on-device WebGPU shaders or cloud neural acceleration.
              </p>
            </div>

            <div className="flex flex-col gap-6">
              {/* Presets Selector */}
              <PromptPresetsModal 
                onSelectPreset={handleSelectPreset}
                onSelectStyle={(s) => setStyle(s)}
                currentPrompt={prompt}
              />

              {/* Prompt Input */}
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-white/50 font-semibold flex items-center gap-2">
                  <Settings size={14} /> Prompt
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe what you want to create (e.g., a sleek cybernetic sports car speeding through rain in Neo-Tokyo)..."
                  className="w-full h-32 bg-white/5 border border-white/10 rounded-xl p-4 text-white placeholder-white/30 focus:outline-none focus:border-white/40 focus:ring-1 focus:ring-white/40 transition-all resize-none font-sans text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Style Select */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-widest text-white/50 font-semibold flex items-center gap-2">
                    <ImageIcon size={14} /> Style
                  </label>
                  <select 
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white appearance-none focus:outline-none focus:border-white/40 transition-all text-sm"
                  >
                    {STYLES.map(s => <option key={s} value={s} className="bg-neutral-900 text-white">{s}</option>)}
                  </select>
                </div>

                {/* Resolution Select */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-widest text-white/50 font-semibold flex items-center gap-2">
                    <Zap size={14} /> Resolution
                  </label>
                  <select 
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white appearance-none focus:outline-none focus:border-white/40 transition-all text-sm"
                  >
                    {RESOLUTIONS.map(r => <option key={r} value={r} className="bg-neutral-900 text-white">{r}</option>)}
                  </select>
                </div>
              </div>

              {/* Execution Engine Selector Row */}
              <div className="p-3 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Cpu size={16} className={mode === 'local' ? 'text-emerald-400' : 'text-white/60'} />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-white/90">Execution Engine</span>
                    <span className="text-[11px] text-white/50">
                      {mode === 'local' && '100% Local WebGPU (On-Device, Zero Data Leaves Machine)'}
                      {mode === 'cloud' && 'Cloud Neural Diffusion (High-Speed)'}
                      {mode === 'auto' && 'Smart Auto Hybrid (WebGPU First with Graceful Neural Fallback)'}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => setMode('auto')}
                    className={`px-2 py-1 rounded text-xs font-mono transition-all ${mode === 'auto' ? 'bg-white text-black font-semibold' : 'bg-white/5 text-white/60 hover:text-white'}`}
                  >
                    Auto
                  </button>
                  <button
                    onClick={() => setMode('local')}
                    className={`px-2 py-1 rounded text-xs font-mono transition-all ${mode === 'local' ? 'bg-emerald-500 text-black font-semibold' : 'bg-white/5 text-white/60 hover:text-white'}`}
                  >
                    Local
                  </button>
                  <button
                    onClick={() => setMode('cloud')}
                    className={`px-2 py-1 rounded text-xs font-mono transition-all ${mode === 'cloud' ? 'bg-sky-400 text-black font-semibold' : 'bg-white/5 text-white/60 hover:text-white'}`}
                  >
                    Cloud
                  </button>
                </div>
              </div>

              <button
                onClick={handleCreate}
                disabled={!prompt.trim() || engineState.status === 'loading_model' || engineState.status === 'generating'}
                className="w-full py-4 bg-white text-black font-semibold rounded-xl hover:bg-neutral-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2 shadow-lg"
              >
                {engineState.status === 'loading_model' || engineState.status === 'generating' ? (
                   <span className="animate-pulse flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-black animate-ping" />
                     Synthesizing Image...
                   </span>
                ) : (
                  <>Create Asset</>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="w-full h-px bg-white/10 my-4" />

        {/* History Section */}
        <div>
          <div className="flex items-center gap-3 mb-8">
            <HistoryIcon className="text-white/50" />
            <h2 className="text-xl font-light tracking-wide">Local Archives</h2>
          </div>
          <HistoryPanel key={refreshHistoryTrigger} />
        </div>

      </main>
    </div>
  );
}
