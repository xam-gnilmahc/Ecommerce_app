import { useEffect, useState } from 'react';
import { Image } from 'react-native';

export type NaturalSize = { w: number; h: number };

// Natural size per URL, probed once and shared, so a small photo is never
// stretched past 1:1; that upscale is the blur.
const sizeCache = new Map<string, NaturalSize>();

export const useNaturalSize = (uri?: string): NaturalSize | undefined => {
  const [state, setState] = useState<{ uri: string; w?: number; h?: number }>({
    uri: '',
  });

  useEffect(() => {
    if (!uri) return;
    const hit = sizeCache.get(uri);
    if (hit) {
      setState({ uri, ...hit });
      return;
    }
    let alive = true;
    Image.getSize(
      uri,
      (w, h) => {
        sizeCache.set(uri, { w, h });
        if (alive) setState({ uri, w, h });
      },
      () => {
        if (alive) setState({ uri });
      },
    );
    return () => {
      alive = false;
    };
  }, [uri]);

  if (!uri) return undefined;
  if (state.uri === uri && state.w && state.h) {
    return { w: state.w, h: state.h };
  }
  return sizeCache.get(uri);
};

// Largest size that fits the box without scaling past 1:1. The old
// 1/PixelRatio cap shrank every image to source÷3 (260×312 showed as 90dp in
// a 330dp box).
export const fitSize = (w: number, h: number, maxW: number, maxH: number) => {
  const scale = Math.min(maxW / w, maxH / h, 1);
  return { width: w * scale, height: h * scale };
};

// Synchronous fit for URLs already probed (thumbnails reuse the main probe).
export const cachedFit = (uri: string, maxW: number, maxH: number) => {
  const natural = sizeCache.get(uri);
  return natural ? fitSize(natural.w, natural.h, maxW, maxH) : null;
};

// Warm the cache ahead of time so the fit style is ready on first paint.
export const prefetchSize = (uri?: string) => {
  if (!uri || sizeCache.has(uri)) return;
  Image.getSize(
    uri,
    (w, h) => sizeCache.set(uri, { w, h }),
    () => {},
  );
};
