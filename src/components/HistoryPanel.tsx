import { useEffect, useState } from 'react';
import { getGenerations, GenerationRecord } from '../lib/db';
import WatermarkedImage from './WatermarkedImage';

export default function HistoryPanel() {
  const [history, setHistory] = useState<GenerationRecord[]>([]);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const records = await getGenerations();
      // Sort newest first
      setHistory(records.sort((a, b) => b.date - a.date));
    } catch (e) {
      console.error("Failed to load history", e);
    }
  };

  if (history.length === 0) {
    return (
      <div className="text-white/40 text-center py-12 text-sm font-light">
        No generations yet. Create your first asset above.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
      {history.map((record) => (
        <div key={record.id} className="flex flex-col gap-3">
          <div className="aspect-square">
            <WatermarkedImage src={record.imageUrl} />
          </div>
          <div className="px-1">
            <p className="text-white/90 text-sm line-clamp-2 leading-tight">
              {record.prompt}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] text-white/50 uppercase tracking-wider border border-white/10 px-2 py-1 rounded-full">
                {record.style}
              </span>
              <span className="text-[10px] text-white/50 uppercase tracking-wider border border-white/10 px-2 py-1 rounded-full">
                {record.resolution}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
