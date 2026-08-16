import Dexie, { type Table } from 'dexie';

/**
 * A saved tabletop. Fleshed out in later rungs (L9); defined now so the
 * database opens at a stable schema from the very first build.
 */
export interface Board {
  id?: number;
  name: string;
  createdAt: number;
  updatedAt: number;
}

/** Single-row key/value storage for the current board's persisted state. */
export interface KV {
  key: string;
  data: unknown;
}

/** Imported images (backgrounds, token art), stored as data URLs by id. */
export interface StoredImage {
  id: string;
  dataUrl: string;
}

export class SoloVttDB extends Dexie {
  boards!: Table<Board, number>;
  kv!: Table<KV, string>;
  images!: Table<StoredImage, string>;

  constructor() {
    super('solovtt');
    this.version(1).stores({
      boards: '++id, name, updatedAt',
    });
    this.version(2).stores({
      boards: '++id, name, updatedAt',
      kv: 'key',
    });
    this.version(3).stores({
      boards: '++id, name, updatedAt',
      kv: 'key',
      images: 'id',
    });
  }
}

export const db = new SoloVttDB();

export async function saveImage(id: string, dataUrl: string): Promise<void> {
  await db.images.put({ id, dataUrl });
}

export async function loadImages(): Promise<Record<string, string>> {
  const rows = await db.images.toArray();
  const map: Record<string, string> = {};
  for (const r of rows) map[r.id] = r.dataUrl;
  return map;
}

export async function deleteImage(id: string): Promise<void> {
  await db.images.delete(id);
}
