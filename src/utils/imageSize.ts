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

// Largest size that fits the box without pushing the photo past 1:1 logical
// pixels. The old 1/PixelRatio cap here shrank every image to source÷3 —
// our ~260×312 product photos rendered as 90dp postage stamps in a 330dp
// box. Contain now fills the frame; upscaling low-res sources is the price
// of their file size, and the 1 cap only stops absurd mush (icons etc).
export const fitSize = (w: number, h: number, maxW: number, maxH: number) => {
  const scale = Math.min(maxW / w, maxH / h, 1);
  return { width: w * scale, height: h * scale };
};

// Synchronous fit for URLs already probed (thumbnails reuse the main probe).
export const cachedFit = (uri: string, maxW: number, maxH: number) => {
  const natural = sizeCache.get(uri);
  return natural ? fitSize(natural.w, natural.h, maxW, maxH) : null;
};

// Warm the cache for a URI (fire-and-forget) so the fit style is ready on
// first paint instead of popping in after the async probe resolves.
export const prefetchSize = (uri?: string) => {
  if (!uri || sizeCache.has(uri)) return;
  Image.getSize(
    uri,
    (w, h) => sizeCache.set(uri, { w, h }),
    () => {},
  );
};
