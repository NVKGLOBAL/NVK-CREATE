import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface GenerationRecord {
  id: string;
  prompt: string;
  enhancedPrompt: string;
  style: string;
  resolution: string;
  model: string;
  date: number;
  imageUrl: string;
}

interface NvkDbSchema extends DBSchema {
  generations: {
    key: string;
    value: GenerationRecord;
    indexes: { 'by-date': number };
  };
}

let dbPromise: Promise<IDBPDatabase<NvkDbSchema>>;

if (typeof window !== 'undefined') {
  dbPromise = openDB<NvkDbSchema>('nvk-create-db', 1, {
    upgrade(db) {
      const store = db.createObjectStore('generations', {
        keyPath: 'id',
      });
      store.createIndex('by-date', 'date');
    },
  });
}

export async function saveGeneration(record: GenerationRecord) {
  const db = await dbPromise;
  await db.put('generations', record);
}

export async function getGenerations(): Promise<GenerationRecord[]> {
  const db = await dbPromise;
  return db.getAllFromIndex('generations', 'by-date');
}
