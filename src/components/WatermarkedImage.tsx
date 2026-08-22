import { useRef } from 'react';
import html2canvas from 'html2canvas';

interface WatermarkedImageProps {
  src: string;
  className?: string;
  onDownload?: () => void;
}

export default function WatermarkedImage({ src, className, onDownload }: WatermarkedImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!containerRef.current) return;
    
    try {
      const canvas = await html2canvas(containerRef.current, {
        scale: 2, // High quality
        useCORS: true,
        backgroundColor: '#000'
      });
      
      const link = document.createElement('a');
      link.download = `NVK_CREATE_${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      if (onDownload) onDownload();
    } catch (err) {
      console.error('Failed to export image', err);
    }
  };

  return (
    <div className={`relative group overflow-hidden rounded-xl border border-white/10 ${className}`}>
      {/* The container that gets captured */}
      <div ref={containerRef} className="relative w-full h-full bg-black">
        <img 
          src={src} 
          alt="Generated" 
          className="w-full h-full object-cover"
        />
        
        {/* NVK Watermark - Cannot be removed in UI */}
        <div className="absolute bottom-4 right-4 text-right pointer-events-none select-none">
          <p className="text-white font-bold text-sm tracking-widest uppercase shadow-black drop-shadow-md">
            NVK CREATE™
          </p>
          <p className="text-white/70 text-[10px] tracking-wider font-light shadow-black drop-shadow-md">
            Experience The Future Today™
          </p>
        </div>
      </div>

      {/* Overlay controls (not captured) */}
      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
        <button 
          onClick={handleDownload}
          className="px-6 py-2 bg-white text-black font-semibold rounded-full hover:bg-gray-200 transition-colors flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
          Export
        </button>
      </div>
    </div>
  );
}
