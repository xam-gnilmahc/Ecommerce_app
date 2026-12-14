import { readJson, writeJson } from './storage';

// Same idea as the web store cookie: the last products you opened.
const KEY = 'RECENTLY_VIEWED';
const MAX_ITEMS = 100;

export const getRecentlyViewedIds = async (): Promise<number[]> => {
  const parsed = await readJson<unknown>(KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed.map(Number).filter(id => !Number.isNaN(id));
};

export const addRecentlyViewed = async (productId: number): Promise<void> => {
  const current = await getRecentlyViewedIds();
  const next = [productId, ...current.filter(id => id !== productId)].slice(
    0,
    MAX_ITEMS,
  );
  await writeJson(KEY, next);
};
