import { useEffect, useState } from 'react';
import { Image } from 'react-native';

export type NaturalSize = { w: number; h: number };

// Natural pixel size per URL, probed once and shared by every screen, so a
// small photo is never stretched past 1:1 — that upscale is the blur.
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

// Largest size that fits the box without scaling the photo above 1:1.
export const fitSize = (w: number, h: number, maxW: number, maxH: number) => {
  const scale = Math.min(maxW / w, maxH / h, 1);
  return { width: w * scale, height: h * scale };
};
