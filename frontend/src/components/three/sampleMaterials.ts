import * as THREE from "three";

export interface RealisticTextureSet {
  woodColor: THREE.CanvasTexture | null;
  woodBump: THREE.CanvasTexture | null;
  leatherBump: THREE.CanvasTexture | null;
  knitColor: THREE.CanvasTexture | null;
  knitBump: THREE.CanvasTexture | null;
  carbonColor: THREE.CanvasTexture | null;
  carbonBump: THREE.CanvasTexture | null;
  gripBump: THREE.CanvasTexture | null;
  fabricColor: THREE.CanvasTexture | null;
  travertineColor: THREE.CanvasTexture | null;
}

let cachedSet: RealisticTextureSet | null = null;

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return [canvas, ctx];
}

function wrapTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  srgb: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function buildWoodTextures(): {
  woodColor: THREE.CanvasTexture | null;
  woodBump: THREE.CanvasTexture | null;
} {
  const colorPair = makeCanvas(256, 256);
  const bumpPair = makeCanvas(256, 256);
  if (!colorPair || !bumpPair) return { woodColor: null, woodBump: null };

  const [cCanvas, cCtx] = colorPair;
  const [bCanvas, bCtx] = bumpPair;

  cCtx.fillStyle = "#9C6638";
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 1) {
    const wave =
      Math.sin(y * 0.14) * 0.45 +
      Math.sin(y * 0.37 + 1.1) * 0.3 +
      Math.cos(y * 0.05) * 0.25;
    const tone = Math.round(wave * 18);
    const r = Math.min(255, Math.max(0, 154 + tone));
    const g = Math.min(255, Math.max(0, 100 + Math.round(tone * 0.72)));
    const b = Math.min(255, Math.max(0, 56 + Math.round(tone * 0.44)));
    cCtx.fillStyle = `rgb(${r},${g},${b})`;
    cCtx.fillRect(0, y, 256, 1);

    const bumpVal = Math.min(255, Math.max(0, 128 + tone * 2));
    bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
    bCtx.fillRect(0, y, 256, 1);
  }

  // Fine natural wood pores / longitudinal fibers
  for (let i = 0; i < 160; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const len = 24 + (i % 48);
    cCtx.fillStyle = i % 3 === 0 ? "rgba(86, 48, 22, 0.28)" : "rgba(189, 134, 82, 0.22)";
    cCtx.fillRect(x, y, len, 1);
    bCtx.fillStyle = i % 2 === 0 ? "rgba(95, 95, 95, 0.35)" : "rgba(155, 155, 155, 0.25)";
    bCtx.fillRect(x, y, len, 1);
  }

  return {
    woodColor: wrapTexture(cCanvas, 2, 2, true),
    woodBump: wrapTexture(bCanvas, 2, 2, false),
  };
}

function buildKnitTextures(): {
  knitColor: THREE.CanvasTexture | null;
  knitBump: THREE.CanvasTexture | null;
} {
  const colorPair = makeCanvas(128, 128);
  const bumpPair = makeCanvas(128, 128);
  if (!colorPair || !bumpPair) return { knitColor: null, knitBump: null };

  const [cCanvas, cCtx] = colorPair;
  const [bCanvas, bCtx] = bumpPair;

  cCtx.fillStyle = "#F5F7FA";
  cCtx.fillRect(0, 0, 128, 128);
  bCtx.fillStyle = "#B8B8B8";
  bCtx.fillRect(0, 0, 128, 128);

  const step = 8;
  for (let y = 0; y < 128; y += step) {
    const offset = (y / step) % 2 === 0 ? 0 : step / 2;
    for (let x = -step; x < 128 + step; x += step) {
      cCtx.fillStyle = "#E4E8EE";
      cCtx.beginPath();
      cCtx.ellipse(x + offset, y + 3, 2.3, 1.5, 0, 0, Math.PI * 2);
      cCtx.fill();

      cCtx.fillStyle = "#FFFFFF";
      cCtx.beginPath();
      cCtx.ellipse(x + offset + 2, y + 6, 1.8, 1.2, 0, 0, Math.PI * 2);
      cCtx.fill();

      bCtx.fillStyle = "#707070";
      bCtx.beginPath();
      bCtx.ellipse(x + offset, y + 3, 2.3, 1.5, 0, 0, Math.PI * 2);
      bCtx.fill();

      bCtx.fillStyle = "#ECECEC";
      bCtx.beginPath();
      bCtx.ellipse(x + offset + 2, y + 6, 2.0, 1.4, 0, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  return {
    knitColor: wrapTexture(cCanvas, 6, 6, true),
    knitBump: wrapTexture(bCanvas, 6, 6, false),
  };
}

function buildLeatherBump(): THREE.CanvasTexture | null {
  const pair = makeCanvas(128, 128);
  if (!pair) return null;
  const [canvas, ctx] = pair;
  ctx.fillStyle = "#888888";
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 6) {
    for (let x = 0; x < 128; x += 6) {
      const jitterX = ((x * 17 + y * 31) % 5) - 2;
      const jitterY = ((x * 29 + y * 13) % 5) - 2;
      const shade = 118 + ((x * 7 + y * 11) % 34);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.arc(x + jitterX, y + jitterY, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return wrapTexture(canvas, 5, 5, false);
}

function buildCarbonTextures(): {
  carbonColor: THREE.CanvasTexture | null;
  carbonBump: THREE.CanvasTexture | null;
} {
  const colorPair = makeCanvas(64, 64);
  const bumpPair = makeCanvas(64, 64);
  if (!colorPair || !bumpPair) return { carbonColor: null, carbonBump: null };

  const [cCanvas, cCtx] = colorPair;
  const [bCanvas, bCtx] = bumpPair;

  cCtx.fillStyle = "#1E2229";
  cCtx.fillRect(0, 0, 64, 64);
  bCtx.fillStyle = "#777777";
  bCtx.fillRect(0, 0, 64, 64);

  const cell = 8;
  for (let y = 0; y < 64; y += cell) {
    for (let x = 0; x < 64; x += cell) {
      const alt = ((x + y) / cell) % 2 === 0;
      cCtx.fillStyle = alt ? "#2A2F38" : "#181B21";
      cCtx.fillRect(x, y, cell, cell);
      bCtx.fillStyle = alt ? "#A6A6A6" : "#646464";
      bCtx.fillRect(x, y, cell - 1, cell - 1);
    }
  }

  return {
    carbonColor: wrapTexture(cCanvas, 6, 6, true),
    carbonBump: wrapTexture(bCanvas, 6, 6, false),
  };
}

function buildGripBump(): THREE.CanvasTexture | null {
  const pair = makeCanvas(64, 64);
  if (!pair) return null;
  const [canvas, ctx] = pair;
  ctx.fillStyle = "#686868";
  ctx.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 4) {
    ctx.fillStyle = "#CECECE";
    ctx.fillRect(x, 0, 2, 64);
  }
  return wrapTexture(canvas, 8, 2, false);
}

function buildFabricColor(): THREE.CanvasTexture | null {
  const pair = makeCanvas(128, 128);
  if (!pair) return null;
  const [canvas, ctx] = pair;
  ctx.fillStyle = "#EAE3D5";
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = "rgba(182, 168, 146, 0.35)";
    ctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = "rgba(255, 250, 240, 0.38)";
    ctx.fillRect(x, 0, 1, 128);
  }
  return wrapTexture(canvas, 4, 4, true);
}

function buildTravertineColor(): THREE.CanvasTexture | null {
  const pair = makeCanvas(128, 128);
  if (!pair) return null;
  const [canvas, ctx] = pair;
  ctx.fillStyle = "#DED6C8";
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 3) {
    const shade = Math.sin(y * 0.25) > 0 ? "rgba(188, 176, 156, 0.25)" : "rgba(246, 241, 232, 0.3)";
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, 128, 2);
  }
  return wrapTexture(canvas, 2, 2, true);
}

/** Lazily generates and caches realistic procedural PBR textures for sample assets. */
export function getRealisticTextures(): RealisticTextureSet {
  if (cachedSet) return cachedSet;
  const wood = buildWoodTextures();
  const knit = buildKnitTextures();
  const carbon = buildCarbonTextures();
  cachedSet = {
    woodColor: wood.woodColor,
    woodBump: wood.woodBump,
    leatherBump: buildLeatherBump(),
    knitColor: knit.knitColor,
    knitBump: knit.knitBump,
    carbonColor: carbon.carbonColor,
    carbonBump: carbon.carbonBump,
    gripBump: buildGripBump(),
    fabricColor: buildFabricColor(),
    travertineColor: buildTravertineColor(),
  };
  return cachedSet;
}
