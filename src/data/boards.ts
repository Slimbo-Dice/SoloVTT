import { db } from './db';
import type { PersistData } from '../state/store';

export interface BoardMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

const INDEX_KEY = 'boardIndex';
const CURRENT_KEY = 'currentBoardId';
const LEGACY_KEY = 'current'; // the pre-multi-board single save
const docKey = (id: string) => `board:${id}`;

export async function loadIndex(): Promise<BoardMeta[]> {
  return ((await db.kv.get(INDEX_KEY))?.data as BoardMeta[]) ?? [];
}
export async function saveIndex(list: BoardMeta[]): Promise<void> {
  await db.kv.put({ key: INDEX_KEY, data: list });
}

export async function loadDoc(id: string): Promise<PersistData | null> {
  return ((await db.kv.get(docKey(id)))?.data as PersistData) ?? null;
}
export async function saveDoc(id: string, data: PersistData): Promise<void> {
  await db.kv.put({ key: docKey(id), data });
}
export async function deleteDoc(id: string): Promise<void> {
  await db.kv.delete(docKey(id));
}

export async function loadCurrentId(): Promise<string | null> {
  return ((await db.kv.get(CURRENT_KEY))?.data as string) ?? null;
}
export async function saveCurrentId(id: string): Promise<void> {
  await db.kv.put({ key: CURRENT_KEY, data: id });
}

export async function loadLegacyBoard(): Promise<PersistData | null> {
  return ((await db.kv.get(LEGACY_KEY))?.data as PersistData) ?? null;
}
export async function clearLegacyBoard(): Promise<void> {
  await db.kv.delete(LEGACY_KEY);
}
