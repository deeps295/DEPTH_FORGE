import * as THREE from "three";
import { getRealisticTextures } from "../sampleMaterials";
import type { SampleMaterialMode } from "../RealisticSamples";

export type Vec3 = [number, number, number];

export interface CatalogMaterialPalette {
  walnut: THREE.Material;
  oak: THREE.Material;
  darkWood: THREE.Material;
  matteWhite: THREE.Material;
  cream: THREE.Material;
  steel: THREE.Material;
  chrome: THREE.Material;
  aluminum: THREE.Material;
  iron: THREE.Material;
  brass: THREE.Material;
  copper: THREE.Material;
  gold: THREE.Material;
  carbon: THREE.Material;
  rubber: THREE.Material;
  leatherBlack: THREE.Material;
  leatherCognac: THREE.Material;
  fabricOatmeal: THREE.Material;
  fabricSlate: THREE.Material;
  fabricSage: THREE.Material;
  fabricNavy: THREE.Material;
  fabricCrimson: THREE.Material;
  terracotta: THREE.Material;
  marble: THREE.Material;
  cobalt: THREE.Material;
  emerald: THREE.Material;
  amber: THREE.Material;
  rubyRed: THREE.Material;
  skyBlue: THREE.Material;
  glass: THREE.Material;
  glassDark: THREE.Material;
  glowWarm: THREE.Material;
  greenLed: THREE.Material;
  gumSole: THREE.Material;
}

const paletteCache = new Map<string, CatalogMaterialPalette>();

function stdMat(
  mode: SampleMaterialMode,
  wireframe: boolean,
  params: THREE.MeshStandardMaterialParameters,
  role: "main" | "secondary" | "accent" = "main"
): THREE.MeshStandardMaterial {
  if (mode === "clay") {
    const color =
      role === "secondary" ? "#F1F5F9" : role === "accent" ? "#CBD5E1" : "#E2E8F0";
    return new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.04, wireframe });
  }
  if (mode === "metallic") {
    const color =
      role === "secondary" ? "#CBD5E1" : role === "accent" ? "#64748B" : "#94A3B8";
    return new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.86, wireframe });
  }
  if (mode === "coral") {
    const color =
      role === "secondary" ? "#F8FAFC" : role === "accent" ? "#0F172A" : "#FF6B6B";
    return new THREE.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.14, wireframe });
  }
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined)
  ) as THREE.MeshStandardMaterialParameters;
  return new THREE.MeshStandardMaterial({ ...cleanParams, wireframe });
}

/** Shared realistic PBR material palette cached per (mode, wireframe). */
export function getCatalogPalette(
  mode: SampleMaterialMode = "studio",
  wireframe = false
): CatalogMaterialPalette {
  const key = `${mode}:${wireframe}`;
  const cached = paletteCache.get(key);
  if (cached) return cached;

  const tex = getRealisticTextures();
  const makeGlass = (color: string, opacity: number) =>
    mode === "studio"
      ? new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.06,
          metalness: 0.12,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          transparent: opacity < 1,
          opacity,
          wireframe,
        })
      : stdMat(mode, wireframe, { color }, "accent");

  const pal: CatalogMaterialPalette = {
    walnut: stdMat(mode, wireframe, {
      color: "#9A6234",
      roughness: 0.48,
      metalness: 0.04,
      map: tex.woodColor ?? undefined,
      bumpMap: tex.woodBump ?? undefined,
      bumpScale: 0.018,
    }),
    oak: stdMat(
      mode,
      wireframe,
      {
        color: "#C5935A",
        roughness: 0.52,
        metalness: 0.02,
        map: tex.woodColor ?? undefined,
        bumpMap: tex.woodBump ?? undefined,
        bumpScale: 0.015,
      },
      "secondary"
    ),
    darkWood: stdMat(mode, wireframe, {
      color: "#4B301E",
      roughness: 0.5,
      metalness: 0.05,
      bumpMap: tex.woodBump ?? undefined,
      bumpScale: 0.015,
    }),
    matteWhite: stdMat(
      mode,
      wireframe,
      { color: "#F1F5F9", roughness: 0.45, metalness: 0.05 },
      "secondary"
    ),
    cream: stdMat(
      mode,
      wireframe,
      { color: "#EDE6D6", roughness: 0.6, metalness: 0.02 },
      "secondary"
    ),
    steel: stdMat(mode, wireframe, { color: "#9BA4B0", roughness: 0.25, metalness: 0.86 }),
    chrome: stdMat(
      mode,
      wireframe,
      { color: "#D6DCE4", roughness: 0.12, metalness: 0.94 },
      "secondary"
    ),
    aluminum: stdMat(
      mode,
      wireframe,
      { color: "#BAC2CC", roughness: 0.3, metalness: 0.78 },
      "secondary"
    ),
    iron: stdMat(mode, wireframe, { color: "#22262E", roughness: 0.52, metalness: 0.42 }),
    brass: stdMat(
      mode,
      wireframe,
      { color: "#C69C4E", roughness: 0.26, metalness: 0.85 },
      "accent"
    ),
    copper: stdMat(
      mode,
      wireframe,
      { color: "#B87333", roughness: 0.28, metalness: 0.86 },
      "accent"
    ),
    gold: stdMat(
      mode,
      wireframe,
      { color: "#D4AF37", roughness: 0.2, metalness: 0.92 },
      "accent"
    ),
    carbon: stdMat(mode, wireframe, {
      color: "#252A33",
      roughness: 0.42,
      metalness: 0.28,
      map: tex.carbonColor ?? undefined,
      bumpMap: tex.carbonBump ?? undefined,
      bumpScale: 0.015,
    }),
    rubber: stdMat(mode, wireframe, { color: "#15171C", roughness: 0.88, metalness: 0.04 }),
    leatherBlack: stdMat(mode, wireframe, {
      color: "#1B1D22",
      roughness: 0.74,
      metalness: 0.06,
      bumpMap: tex.leatherBump ?? undefined,
      bumpScale: 0.016,
    }),
    leatherCognac: stdMat(
      mode,
      wireframe,
      {
        color: "#8E4B28",
        roughness: 0.56,
        metalness: 0.05,
        bumpMap: tex.leatherBump ?? undefined,
        bumpScale: 0.015,
      },
      "accent"
    ),
    fabricOatmeal: stdMat(
      mode,
      wireframe,
      {
        color: "#EAE2D3",
        roughness: 0.9,
        metalness: 0.01,
        map: tex.fabricColor ?? undefined,
      },
      "secondary"
    ),
    fabricSlate: stdMat(mode, wireframe, {
      color: "#475569",
      roughness: 0.88,
      metalness: 0.02,
      map: tex.fabricColor ?? undefined,
    }),
    fabricSage: stdMat(mode, wireframe, {
      color: "#5E7B6D",
      roughness: 0.88,
      metalness: 0.02,
      map: tex.fabricColor ?? undefined,
    }),
    fabricNavy: stdMat(mode, wireframe, {
      color: "#253858",
      roughness: 0.86,
      metalness: 0.02,
      map: tex.fabricColor ?? undefined,
    }),
    fabricCrimson: stdMat(
      mode,
      wireframe,
      {
        color: "#8E2B33",
        roughness: 0.86,
        metalness: 0.02,
        map: tex.fabricColor ?? undefined,
      },
      "accent"
    ),
    terracotta: stdMat(
      mode,
      wireframe,
      { color: "#B85C3A", roughness: 0.78, metalness: 0.02 },
      "accent"
    ),
    marble: stdMat(
      mode,
      wireframe,
      {
        color: "#E4DDD0",
        roughness: 0.55,
        metalness: 0.04,
        map: tex.travertineColor ?? undefined,
      },
      "secondary"
    ),
    cobalt: stdMat(mode, wireframe, { color: "#1D4ED8", roughness: 0.34, metalness: 0.42 }),
    emerald: stdMat(mode, wireframe, { color: "#1B6B46", roughness: 0.38, metalness: 0.25 }),
    amber: stdMat(
      mode,
      wireframe,
      { color: "#D97706", roughness: 0.34, metalness: 0.38 },
      "accent"
    ),
    rubyRed: stdMat(
      mode,
      wireframe,
      { color: "#B91C1C", roughness: 0.28, metalness: 0.42 },
      "accent"
    ),
    skyBlue: stdMat(
      mode,
      wireframe,
      { color: "#38BDF8", roughness: 0.32, metalness: 0.2 },
      "accent"
    ),
    glass: makeGlass("#DCE9F7", 0.46),
    glassDark: makeGlass("#0B1F36", 0.94),
    glowWarm: stdMat(
      mode,
      wireframe,
      {
        color: "#FEF3C7",
        roughness: 0.2,
        metalness: 0,
        emissive: "#FDE68A",
        emissiveIntensity: 0.65,
      },
      "accent"
    ),
    greenLed: stdMat(
      mode,
      wireframe,
      {
        color: "#22C55E",
        roughness: 0.25,
        metalness: 0.1,
        emissive: "#16A34A",
        emissiveIntensity: 0.55,
      },
      "accent"
    ),
    gumSole: stdMat(
      mode,
      wireframe,
      { color: "#B89566", roughness: 0.85, metalness: 0.02 },
      "accent"
    ),
  };

  paletteCache.set(key, pal);
  return pal;
}

export function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: Vec3 = [0, 0, 0],
  rot?: Vec3,
  scale?: Vec3
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  parent.add(m);
  return m;
}

export function box(
  parent: THREE.Object3D,
  size: Vec3,
  pos: Vec3,
  mat: THREE.Material,
  rot?: Vec3
): THREE.Mesh {
  return addMesh(parent, new THREE.BoxGeometry(size[0], size[1], size[2]), mat, pos, rot);
}

export function cyl(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  h: number,
  pos: Vec3,
  mat: THREE.Material,
  rot?: Vec3,
  segs = 24
): THREE.Mesh {
  return addMesh(parent, new THREE.CylinderGeometry(rTop, rBot, h, segs), mat, pos, rot);
}

export function sph(
  parent: THREE.Object3D,
  r: number,
  pos: Vec3,
  mat: THREE.Material,
  scale?: Vec3,
  segs = 24
): THREE.Mesh {
  return addMesh(parent, new THREE.SphereGeometry(r, segs, segs), mat, pos, undefined, scale);
}

export function tor(
  parent: THREE.Object3D,
  r: number,
  tube: number,
  pos: Vec3,
  mat: THREE.Material,
  rot?: Vec3,
  arc = Math.PI * 2
): THREE.Mesh {
  return addMesh(parent, new THREE.TorusGeometry(r, tube, 14, 36, arc), mat, pos, rot);
}

export function cone(
  parent: THREE.Object3D,
  r: number,
  h: number,
  pos: Vec3,
  mat: THREE.Material,
  rot?: Vec3,
  segs = 28
): THREE.Mesh {
  return addMesh(parent, new THREE.ConeGeometry(r, h, segs), mat, pos, rot);
}

export function lathe(
  parent: THREE.Object3D,
  points: [number, number][],
  pos: Vec3,
  mat: THREE.Material,
  rot?: Vec3,
  segs = 32
): THREE.Mesh {
  const pts = points.map(([x, y]) => new THREE.Vector2(x, y));
  return addMesh(parent, new THREE.LatheGeometry(pts, segs), mat, pos, rot);
}

export function extrudeShape(
  parent: THREE.Object3D,
  draw: (s: THREE.Shape) => void,
  depth: number,
  bevel: number,
  pos: Vec3,
  mat: THREE.Material,
  rot?: Vec3
): THREE.Mesh {
  const shape = new THREE.Shape();
  draw(shape);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.75,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  return addMesh(parent, geo, mat, pos, rot);
}

/** Centers any generated model at the origin and scales it uniformly to fit studio viewport. */
export function normalizeModelGroup(group: THREE.Group, targetSpan = 1.78): THREE.Group {
  group.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(group);
  if (bbox.isEmpty()) return group;
  const center = bbox.getCenter(new THREE.Vector3());
  const size = bbox.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSpan / maxDim;

  const wrapper = new THREE.Group();
  group.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
  group.scale.setScalar(scale);
  wrapper.add(group);
  return wrapper;
}
