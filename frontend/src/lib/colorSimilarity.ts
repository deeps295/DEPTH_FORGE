/**
 * Real foreground colour histogram comparison utilities for Section 12.
 * Never fabricates scores; returns null when pixel sampling cannot be performed reliably.
 */

const BINS_PER_CHANNEL = 6;
const TOTAL_BINS = BINS_PER_CHANNEL * BINS_PER_CHANNEL * BINS_PER_CHANNEL;

export function buildQuantizedColorHistogram(
  pixels: Uint8ClampedArray,
  options?: { ignoreNearWhiteOrTransparent?: boolean; bgSample?: [number, number, number] }
): Float64Array | null {
  const hist = new Float64Array(TOTAL_BINS);
  let validCount = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];

    if (a < 32) continue;

    if (options?.bgSample) {
      const [br, bg, bb] = options.bgSample;
      const dist = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
      if (dist < 26) continue;
    }

    if (options?.ignoreNearWhiteOrTransparent && r > 244 && g > 246 && b > 248) {
      continue;
    }

    const rBin = Math.min(BINS_PER_CHANNEL - 1, Math.floor((r / 256) * BINS_PER_CHANNEL));
    const gBin = Math.min(BINS_PER_CHANNEL - 1, Math.floor((g / 256) * BINS_PER_CHANNEL));
    const bBin = Math.min(BINS_PER_CHANNEL - 1, Math.floor((b / 256) * BINS_PER_CHANNEL));
    hist[rBin * BINS_PER_CHANNEL * BINS_PER_CHANNEL + gBin * BINS_PER_CHANNEL + bBin] += 1;
    validCount += 1;
  }

  if (validCount < 25) return null;

  for (let i = 0; i < TOTAL_BINS; i += 1) {
    hist[i] /= validCount;
  }
  return hist;
}

/**
 * Compute Bhattacharyya similarity coefficient [0..100%] between two normalized histograms.
 */
export function computeHistogramSimilarityPercent(
  histA: Float64Array,
  histB: Float64Array
): number {
  let bc = 0;
  for (let i = 0; i < histA.length; i += 1) {
    bc += Math.sqrt(histA[i] * histB[i]);
  }
  return Math.max(0, Math.min(100, Math.round(bc * 100)));
}

function sampleImageUrlPixels(url: string, size = 72): Promise<Uint8ClampedArray | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, size, size);
        resolve(ctx.getImageData(0, 0, size, size).data);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function sampleWebGLCanvasPixels(
  webglCanvas: HTMLCanvasElement,
  size = 72
): { data: Uint8ClampedArray; bgSample: [number, number, number] } | null {
  try {
    const offscreen = document.createElement("canvas");
    offscreen.width = size;
    offscreen.height = size;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(webglCanvas, 0, 0, size, size);
    const imgData = ctx.getImageData(0, 0, size, size).data;
    // Top-left corner pixel gives rendered backdrop sample
    const bgSample: [number, number, number] = [imgData[0], imgData[1], imgData[2]];
    return { data: imgData, bgSample };
  } catch {
    return null;
  }
}

export async function calculateEstimatedColourSimilarity(
  inputImageUrl: string,
  webglCanvas: HTMLCanvasElement | null
): Promise<{ percent: number; sampledForegroundPixels: boolean } | null> {
  if (!inputImageUrl || !webglCanvas) return null;

  const [inputPixels, renderSample] = await Promise.all([
    sampleImageUrlPixels(inputImageUrl),
    Promise.resolve(sampleWebGLCanvasPixels(webglCanvas)),
  ]);

  if (!inputPixels || !renderSample) return null;

  const histInput = buildQuantizedColorHistogram(inputPixels, {
    ignoreNearWhiteOrTransparent: true,
  });
  const histRender = buildQuantizedColorHistogram(renderSample.data, {
    bgSample: renderSample.bgSample,
  });

  if (!histInput || !histRender) return null;

  const percent = computeHistogramSimilarityPercent(histInput, histRender);
  return { percent, sampledForegroundPixels: true };
}
