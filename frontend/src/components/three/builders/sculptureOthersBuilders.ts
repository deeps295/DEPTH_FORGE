import * as THREE from "three";
import {
  addMesh,
  box,
  cone,
  cyl,
  extrudeShape,
  lathe,
  sph,
  tor,
  type CatalogMaterialPalette,
} from "./builderUtils";

export function buildSculptureOrOther(
  shape: string,
  g: THREE.Group,
  p: CatalogMaterialPalette
): boolean {
  switch (shape) {
    // ================= SCULPTURES (20) =================
    case "sculpture": {
      addMesh(g, new THREE.TorusKnotGeometry(0.56, 0.18, 128, 24), p.copper, [0, 0.14, 0]);
      cyl(g, 0.54, 0.6, 0.22, [0, -0.78, 0], p.marble, undefined, 36);
      return true;
    }

    case "marble_bust": {
      box(g, [0.64, 0.36, 0.64], [0, -0.74, 0], p.marble);
      cyl(g, 0.22, 0.26, 0.34, [0, -0.4, 0], p.marble);
      box(g, [0.76, 0.42, 0.38], [0, -0.1, 0], p.marble);
      cyl(g, 0.13, 0.14, 0.22, [0, 0.22, 0], p.marble);
      sph(g, 0.28, [0, 0.52, 0.04], p.marble, [0.9, 1.12, 0.95]);
      return true;
    }

    case "stone_monolith": {
      box(g, [0.96, 0.26, 0.96], [0, -0.78, 0], p.iron);
      box(g, [0.68, 0.44, 0.56], [-0.08, -0.4, 0], p.marble, [0, 0.2, 0]);
      box(g, [0.54, 0.48, 0.52], [0.1, 0.08, 0], p.iron, [0, -0.25, 0.08]);
      box(g, [0.44, 0.44, 0.44], [-0.04, 0.54, 0], p.marble, [0, 0.4, -0.06]);
      return true;
    }

    case "nautilus_shell": {
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const a = t * Math.PI * 2.4;
        const r = 0.08 + t * 0.58;
        const tube = 0.04 + t * 0.22;
        sph(g, tube, [Math.cos(a) * r, Math.sin(a) * r, 0], i % 2 === 0 ? p.cream : p.terracotta);
      }
      return true;
    }

    case "origami_crane": {
      addMesh(g, new THREE.OctahedronGeometry(0.46, 0), p.matteWhite, [0, 0, 0], [0, 0.4, 0], [1.2, 0.75, 0.9]);
      cone(g, 0.16, 0.72, [0.56, 0.34, 0], p.cream, [0, 0, -0.82], 4);
      cone(g, 0.14, 0.68, [-0.54, 0.26, 0], p.cream, [0, 0, 0.72], 4);
      cone(g, 0.34, 0.96, [0, 0.12, 0.58], p.matteWhite, [1.2, 0, 0], 4);
      cone(g, 0.34, 0.96, [0, 0.12, -0.58], p.matteWhite, [-1.2, 0, 0], 4);
      return true;
    }

    case "kinetic_mobile": {
      cyl(g, 0.48, 0.56, 0.16, [0, -0.82, 0], p.walnut, undefined, 32);
      cyl(g, 0.03, 0.03, 0.48, [0, -0.54, 0], p.iron);
      tor(g, 0.64, 0.035, [0, 0.24, 0], p.brass, [0.4, 0.2, 0]);
      tor(g, 0.46, 0.03, [0, 0.24, 0], p.iron, [-0.35, 0.6, 0]);
      tor(g, 0.28, 0.025, [0, 0.24, 0], p.copper, [0.8, 0, 0.4]);
      sph(g, 0.12, [0, 0.24, 0], p.gold);
      return true;
    }

    case "mobius_loop": {
      box(g, [0.68, 0.18, 0.68], [0, -0.78, 0], p.iron);
      tor(g, 0.6, 0.13, [0, 0.08, 0], p.steel, [0.3, 0.4, 0]);
      tor(g, 0.42, 0.07, [0, 0.08, 0], p.aluminum, [-0.5, -0.3, 0]);
      return true;
    }

    case "horse_sculpture": {
      box(g, [0.92, 0.18, 0.48], [0, -0.76, 0], p.marble);
      box(g, [0.78, 0.36, 0.28], [0, -0.08, 0], p.copper);
      box(g, [0.24, 0.58, 0.22], [0.34, 0.32, 0], p.copper, [0, 0, -0.45]);
      box(g, [0.32, 0.18, 0.18], [0.56, 0.54, 0], p.copper, [0, 0, -0.4]);
      for (const x of [-0.28, 0.26]) {
        for (const z of [-0.08, 0.08]) {
          cyl(g, 0.045, 0.032, 0.54, [x, -0.42, z], p.copper);
        }
      }
      return true;
    }

    case "amphora": {
      lathe(
        g,
        [
          [0, -0.78],
          [0.26, -0.78],
          [0.2, -0.62],
          [0.54, -0.05],
          [0.44, 0.32],
          [0.18, 0.54],
          [0.26, 0.78],
        ],
        [0, 0, 0],
        p.terracotta,
        undefined,
        36
      );
      tor(g, 0.46, 0.02, [0, 0.12, 0], p.iron, [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) {
        tor(g, 0.24, 0.036, [s * 0.34, 0.36, 0], p.terracotta, undefined, Math.PI * 1.15);
      }
      return true;
    }

    case "torii_arch": {
      for (const x of [-0.66, 0.66]) {
        cyl(g, 0.13, 0.16, 0.16, [x, -0.78, 0], p.iron);
        cyl(g, 0.085, 0.1, 1.48, [x, 0, 0], p.rubyRed);
      }
      box(g, [1.96, 0.12, 0.18], [0, 0.72, 0], p.rubyRed);
      box(g, [2.04, 0.07, 0.2], [0, 0.8, 0], p.iron);
      box(g, [1.58, 0.09, 0.12], [0, 0.38, 0], p.rubyRed);
      box(g, [0.12, 0.26, 0.12], [0, 0.55, 0], p.iron);
      return true;
    }

    case "crystal_cluster": {
      cyl(g, 0.64, 0.78, 0.26, [0, -0.62, 0], p.iron, undefined, 7);
      for (const [x, z, h, tiltX, tiltZ] of [
        [0, 0, 1.24, 0.05, -0.06],
        [-0.28, 0.18, 0.86, 0.25, 0.34],
        [0.3, -0.14, 0.94, -0.22, -0.28],
        [0.14, 0.28, 0.72, 0.34, -0.18],
        [-0.22, -0.24, 0.76, -0.28, 0.22],
      ]) {
        cyl(g, 0.02, 0.16, h, [x, -0.5 + h * 0.45, z], p.skyBlue, [tiltX, 0.4, tiltZ], 6);
      }
      return true;
    }

    case "brass_arches": {
      box(g, [1.58, 0.14, 0.56], [0, -0.68, 0], p.marble);
      tor(g, 0.68, 0.075, [0, -0.6, 0], p.brass, undefined, Math.PI);
      tor(g, 0.46, 0.065, [0, -0.6, 0.06], p.copper, undefined, Math.PI);
      tor(g, 0.26, 0.055, [0, -0.6, 0.12], p.walnut, undefined, Math.PI);
      return true;
    }

    case "wooden_owl": {
      sph(g, 0.56, [0, -0.14, 0], p.walnut, [0.85, 1.25, 0.85]);
      sph(g, 0.36, [0, 0.46, 0.04], p.oak, [1.05, 0.85, 0.9]);
      for (const s of [-1, 1]) {
        tor(g, 0.14, 0.032, [s * 0.15, 0.48, 0.3], p.brass);
        sph(g, 0.08, [s * 0.15, 0.48, 0.3], p.iron);
        cone(g, 0.09, 0.22, [s * 0.24, 0.76, 0.04], p.darkWood, [0, 0, -s * 0.35]);
      }
      cone(g, 0.07, 0.16, [0, 0.38, 0.38], p.brass, [Math.PI / 2, 0, 0]);
      return true;
    }

    case "polyhedron_star": {
      addMesh(g, new THREE.IcosahedronGeometry(0.68, 0), p.copper, [0, 0.16, 0]);
      addMesh(g, new THREE.DodecahedronGeometry(0.62, 0), p.iron, [0, 0.16, 0], [0.4, 0.4, 0]);
      cyl(g, 0.44, 0.52, 0.16, [0, -0.78, 0], p.marble);
      return true;
    }

    case "metal_lotus": {
      cyl(g, 0.38, 0.44, 0.14, [0, -0.74, 0], p.brass);
      cyl(g, 0.04, 0.04, 0.62, [0, -0.38, 0], p.brass);
      sph(g, 0.14, [0, 0.08, 0], p.gold);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        extrudeShape(
          g,
          (s) => {
            s.moveTo(0, 0);
            s.quadraticCurveTo(0.24, 0.22, 0.02, 0.64);
            s.quadraticCurveTo(-0.2, 0.22, 0, 0);
          },
          0.03,
          0.01,
          [Math.cos(a) * 0.14, -0.02, Math.sin(a) * 0.14],
          p.emerald,
          [Math.sin(a) * 0.72, -a, -Math.cos(a) * 0.72]
        );
      }
      return true;
    }

    case "zen_fountain": {
      cyl(g, 0.76, 0.66, 0.18, [0, -0.62, 0], p.iron, undefined, 36);
      cyl(g, 0.58, 0.5, 0.16, [0, -0.22, 0], p.steel, undefined, 36);
      cyl(g, 0.38, 0.32, 0.14, [0, 0.16, 0], p.iron, undefined, 36);
      sph(g, 0.22, [0, 0.46, 0], p.marble);
      return true;
    }

    case "armillary_sphere": {
      cyl(g, 0.48, 0.54, 0.18, [0, -0.78, 0], p.walnut, undefined, 32);
      cyl(g, 0.04, 0.05, 0.36, [0, -0.5, 0], p.brass);
      tor(g, 0.62, 0.035, [0, 0.22, 0], p.brass, [0.3, 0, 0]);
      tor(g, 0.62, 0.035, [0, 0.22, 0], p.brass, [0.3, Math.PI / 2, 0]);
      tor(g, 0.54, 0.03, [0, 0.22, 0], p.copper, [Math.PI / 2, 0.4, 0]);
      sph(g, 0.15, [0, 0.22, 0], p.cobalt);
      return true;
    }

    case "embrace_ribbon": {
      box(g, [0.76, 0.18, 0.76], [0, -0.82, 0], p.iron);
      cyl(g, 0.12, 0.2, 1.38, [-0.14, -0.04, 0], p.terracotta, [0.06, 0, -0.18]);
      cyl(g, 0.1, 0.18, 1.32, [0.14, -0.06, 0], p.cream, [-0.06, 0, 0.18]);
      return true;
    }

    case "stepped_pyramid": {
      const tiers = [1.56, 1.24, 0.94, 0.64, 0.38];
      tiers.forEach((w, i) => {
        box(g, [w, 0.24, w], [0, -0.62 + i * 0.24, 0], i % 2 === 0 ? p.marble : p.oak);
      });
      box(g, [0.34, 1.05, 0.22], [0, -0.12, 0.46], p.marble, [-0.62, 0, 0]);
      return true;
    }

    case "glass_orb": {
      tor(g, 0.36, 0.055, [0, -0.62, 0], p.brass, [Math.PI / 2, 0, 0]);
      sph(g, 0.64, [0, 0.08, 0], p.glass, undefined, 36);
      tor(g, 0.34, 0.1, [0, 0.08, 0], p.cobalt, [0.5, 0.4, 0]);
      sph(g, 0.16, [0, 0.08, 0], p.amber);
      return true;
    }

    // ================= OTHERS (20) =================
    case "guitar": {
      extrudeShape(
        g,
        (s) => {
          s.moveTo(0, -0.68);
          s.bezierCurveTo(0.56, -0.68, 0.64, -0.22, 0.34, 0.02);
          s.bezierCurveTo(0.5, 0.22, 0.42, 0.56, 0, 0.56);
          s.bezierCurveTo(-0.42, 0.56, -0.5, 0.22, -0.34, 0.02);
          s.bezierCurveTo(-0.64, -0.22, -0.56, -0.68, 0, -0.68);
        },
        0.18,
        0.02,
        [0, -0.34, 0],
        p.oak
      );
      cyl(g, 0.15, 0.15, 0.21, [0, -0.22, 0], p.darkWood, [Math.PI / 2, 0, 0]);
      box(g, [0.28, 0.08, 0.04], [0, -0.62, 0.11], p.darkWood);
      box(g, [0.12, 0.94, 0.06], [0, 0.62, 0.05], p.walnut);
      box(g, [0.2, 0.3, 0.06], [0, 1.18, 0.04], p.darkWood);
      return true;
    }

    case "violin": {
      extrudeShape(
        g,
        (s) => {
          s.moveTo(0, -0.64);
          s.bezierCurveTo(0.46, -0.64, 0.52, -0.24, 0.22, -0.02);
          s.bezierCurveTo(0.4, 0.18, 0.36, 0.48, 0, 0.48);
          s.bezierCurveTo(-0.36, 0.48, -0.4, 0.18, -0.22, -0.02);
          s.bezierCurveTo(-0.52, -0.24, -0.46, -0.64, 0, -0.64);
        },
        0.14,
        0.02,
        [-0.08, -0.28, 0],
        p.terracotta
      );
      box(g, [0.09, 0.88, 0.05], [-0.08, 0.56, 0.06], p.leatherBlack);
      cyl(g, 0.015, 0.015, 1.65, [0.48, 0.05, 0.1], p.oak, [0, 0, 0.12]);
      return true;
    }

    case "chess_king": {
      box(g, [0.96, 0.1, 0.96], [0, -0.86, 0], p.marble);
      lathe(
        g,
        [
          [0, -0.78],
          [0.36, -0.78],
          [0.32, -0.64],
          [0.14, -0.2],
          [0.2, 0.26],
          [0.3, 0.46],
          [0.26, 0.58],
          [0, 0.62],
        ],
        [0, 0, 0],
        p.walnut,
        undefined,
        36
      );
      box(g, [0.1, 0.34, 0.08], [0, 0.78, 0], p.walnut);
      box(g, [0.24, 0.09, 0.08], [0, 0.82, 0], p.walnut);
      return true;
    }

    case "telescope": {
      cyl(g, 0.12, 0.08, 1.56, [0, 0.34, 0], p.brass, [0, 0, -0.48], 28);
      cyl(g, 0.14, 0.14, 0.08, [0.68, 0.68, 0], p.copper, [0, 0, -0.48]);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        cyl(
          g,
          0.032,
          0.022,
          1.22,
          [Math.cos(a) * 0.26, -0.34, Math.sin(a) * 0.26],
          p.walnut,
          [Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32]
        );
      }
      return true;
    }

    case "microscope": {
      box(g, [0.76, 0.12, 0.92], [0, -0.74, 0], p.iron);
      tor(g, 0.54, 0.075, [0.16, -0.08, 0], p.matteWhite, [0, 0, 1.6], Math.PI * 0.95);
      cyl(g, 0.09, 0.09, 0.58, [0.06, 0.56, 0], p.steel, [0, 0, 0.22]);
      box(g, [0.58, 0.05, 0.58], [-0.14, -0.14, 0], p.iron);
      for (const a of [-0.2, 0, 0.2]) {
        cyl(g, 0.035, 0.028, 0.2, [-0.1 + a, 0.12, 0], p.chrome, [0, 0, a]);
      }
      return true;
    }

    case "poly_die": {
      addMesh(g, new THREE.IcosahedronGeometry(0.76, 0), p.cobalt, [0, 0, 0], [0.3, 0.4, 0]);
      addMesh(g, new THREE.IcosahedronGeometry(0.77, 0), p.gold, [0, 0, 0], [0.3, 0.4, 0]);
      return true;
    }

    case "soccer_ball": {
      sph(g, 0.72, [0, 0, 0], p.matteWhite, undefined, 32);
      for (const [x, y, z] of [
        [0, 0.7, 0],
        [0, -0.7, 0],
        [0.64, 0.22, 0.22],
        [-0.64, 0.22, 0.22],
        [0, 0.22, 0.68],
        [0, 0.22, -0.68],
      ]) {
        sph(g, 0.2, [x, y, z], p.iron, [1, 1, 1], 12);
      }
      return true;
    }

    case "tennis_racket": {
      tor(g, 0.48, 0.048, [0, 0.34, 0], p.cobalt, undefined, Math.PI * 2);
      for (let i = -3; i <= 3; i++) {
        cyl(g, 0.008, 0.008, 0.88, [i * 0.11, 0.34, 0], p.cream);
        cyl(g, 0.008, 0.008, 0.88, [0, 0.34 + i * 0.11, 0], p.cream, [0, 0, Math.PI / 2]);
      }
      cyl(g, 0.03, 0.03, 0.34, [-0.08, -0.26, 0], p.cobalt, [0, 0, -0.28]);
      cyl(g, 0.03, 0.03, 0.34, [0.08, -0.26, 0], p.cobalt, [0, 0, 0.28]);
      cyl(g, 0.06, 0.068, 0.56, [0, -0.64, 0], p.leatherBlack);
      return true;
    }

    case "treasure_chest": {
      box(g, [1.28, 0.64, 0.84], [0, -0.22, 0], p.walnut);
      cyl(g, 0.42, 0.42, 1.28, [0, 0.12, 0], p.walnut, [0, 0, Math.PI / 2], 24);
      for (const x of [-0.46, 0.46]) {
        box(g, [0.08, 0.7, 0.88], [x, -0.2, 0], p.iron);
        cyl(g, 0.44, 0.44, 0.08, [x, 0.12, 0], p.iron, [0, 0, Math.PI / 2]);
      }
      box(g, [0.18, 0.22, 0.08], [0, 0.02, 0.44], p.gold);
      return true;
    }

    case "camping_lantern": {
      cyl(g, 0.38, 0.44, 0.24, [0, -0.58, 0], p.emerald, undefined, 28);
      cyl(g, 0.34, 0.34, 0.62, [0, -0.14, 0], p.glass, undefined, 28);
      cyl(g, 0.1, 0.1, 0.34, [0, -0.14, 0], p.glowWarm);
      cone(g, 0.46, 0.24, [0, 0.3, 0], p.emerald);
      tor(g, 0.34, 0.025, [0, 0.42, 0], p.chrome, undefined, Math.PI);
      return true;
    }

    case "compass": {
      cyl(g, 0.64, 0.64, 0.18, [0, -0.06, 0], p.brass, [Math.PI / 2, 0, 0], 36);
      cyl(g, 0.56, 0.56, 0.2, [0, -0.06, 0], p.cream, [Math.PI / 2, 0, 0], 36);
      cone(g, 0.07, 0.38, [0.12, 0.08, 0.08], p.rubyRed, [0, 0, -0.55]);
      cone(g, 0.07, 0.38, [-0.12, -0.18, 0.08], p.iron, [0, 0, 2.6]);
      tor(g, 0.12, 0.03, [0, 0.68, 0], p.brass);
      return true;
    }

    case "tea_set": {
      box(g, [1.56, 0.07, 0.96], [0, -0.44, 0], p.oak);
      sph(g, 0.36, [-0.28, -0.16, 0], p.fabricNavy, [1.1, 0.85, 1.1]);
      cyl(g, 0.035, 0.055, 0.34, [0.1, -0.08, 0], p.fabricNavy, [0, 0, -0.75]);
      tor(g, 0.2, 0.032, [-0.62, -0.12, 0], p.fabricNavy, undefined, Math.PI);
      for (const z of [-0.2, 0.24]) {
        cyl(g, 0.14, 0.1, 0.22, [0.46, -0.3, z], p.cream);
      }
      return true;
    }

    case "walkie_talkie": {
      box(g, [0.56, 1.06, 0.32], [0, -0.22, 0], p.iron);
      box(g, [0.44, 0.36, 0.04], [0, 0.02, 0.16], p.amber);
      box(g, [0.42, 0.24, 0.04], [0, -0.42, 0.16], p.steel);
      cyl(g, 0.028, 0.045, 0.72, [-0.16, 0.66, 0], p.rubber);
      return true;
    }

    case "balance_scale": {
      cyl(g, 0.42, 0.48, 0.12, [0, -0.76, 0], p.walnut);
      cyl(g, 0.045, 0.055, 1.36, [0, -0.06, 0], p.brass);
      box(g, [1.56, 0.045, 0.06], [0, 0.58, 0], p.brass);
      for (const x of [-0.68, 0.68]) {
        cyl(g, 0.012, 0.012, 0.66, [x, 0.24, 0], p.gold);
        cyl(g, 0.28, 0.16, 0.08, [x, -0.1, 0], p.brass);
      }
      return true;
    }

    case "candelabra": {
      cyl(g, 0.38, 0.44, 0.12, [0, -0.76, 0], p.brass);
      cyl(g, 0.05, 0.06, 0.94, [0, -0.26, 0], p.brass);
      tor(g, 0.42, 0.032, [0, 0.16, 0], p.brass, [0, 0, Math.PI], Math.PI);
      for (const x of [-0.42, 0, 0.42]) {
        cyl(g, 0.065, 0.065, 0.44, [x, 0.4, 0], p.cream);
        cone(g, 0.045, 0.12, [x, 0.68, 0], p.glowWarm);
      }
      return true;
    }

    case "trophy_cup": {
      box(g, [0.58, 0.24, 0.58], [0, -0.74, 0], p.walnut);
      lathe(
        g,
        [
          [0, -0.6],
          [0.24, -0.6],
          [0.1, -0.16],
          [0.44, 0.44],
          [0.48, 0.64],
          [0.4, 0.64],
          [0.12, 0],
        ],
        [0, 0, 0],
        p.gold,
        undefined,
        36
      );
      for (const s of [-1, 1]) {
        tor(g, 0.22, 0.035, [s * 0.46, 0.26, 0], p.gold, undefined, Math.PI * 1.2);
      }
      return true;
    }

    case "studio_mic": {
      cyl(g, 0.42, 0.46, 0.08, [0, -0.82, 0], p.iron);
      cyl(g, 0.035, 0.04, 0.56, [0, -0.52, 0], p.iron);
      tor(g, 0.34, 0.035, [0, -0.06, 0], p.steel, [Math.PI / 2, 0, 0]);
      cyl(g, 0.18, 0.16, 0.56, [0, 0.06, 0], p.iron, undefined, 28);
      sph(g, 0.2, [0, 0.42, 0], p.aluminum, [0.95, 1.25, 0.95]);
      return true;
    }

    case "journal": {
      box(g, [1.06, 1.38, 0.22], [-0.14, 0, 0], p.leatherCognac, [0.1, -0.25, 0]);
      box(g, [1.02, 1.3, 0.16], [-0.12, 0, 0], p.cream, [0.1, -0.25, 0]);
      box(g, [0.16, 1.38, 0.25], [-0.08, 0, 0], p.brass, [0.1, -0.25, 0]);
      cyl(g, 0.035, 0.03, 0.96, [0.64, -0.1, 0.2], p.iron, [0.1, 0, -0.25]);
      cone(g, 0.032, 0.14, [0.5, 0.4, 0.2], p.gold, [0.1, 0, -0.25]);
      return true;
    }

    case "terrarium": {
      cyl(g, 0.62, 0.68, 0.36, [0, -0.52, 0], p.terracotta, undefined, 8);
      sph(g, 0.54, [0, -0.32, 0], p.emerald, [1, 0.55, 1]);
      addMesh(g, new THREE.IcosahedronGeometry(0.68, 1), p.glass, [0, 0.08, 0]);
      return true;
    }

    case "brass_hourglass": {
      cyl(g, 0.52, 0.52, 0.1, [0, -0.76, 0], p.walnut, undefined, 32);
      cyl(g, 0.52, 0.52, 0.1, [0, 0.76, 0], p.walnut, undefined, 32);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        cyl(g, 0.03, 0.03, 1.48, [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], p.brass);
      }
      cone(g, 0.38, 0.7, [0, -0.34, 0], p.glass);
      cone(g, 0.38, 0.7, [0, 0.34, 0], p.glass, [Math.PI, 0, 0]);
      cone(g, 0.32, 0.44, [0, -0.44, 0], p.cream);
      return true;
    }

    case "vintage_globe": {
      cyl(g, 0.44, 0.5, 0.14, [0, -0.78, 0], p.walnut, undefined, 32);
      cyl(g, 0.045, 0.05, 0.42, [0, -0.52, 0], p.brass);
      tor(g, 0.64, 0.038, [0, 0.14, 0], p.brass, [0, 0, -0.4], Math.PI);
      sph(g, 0.52, [0, 0.14, 0], p.cobalt, undefined, 36);
      sph(g, 0.525, [0.1, 0.22, 0.1], p.emerald, [0.46, 0.38, 0.92]);
      return true;
    }

    default:
      return false;
  }
}
