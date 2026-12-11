import * as THREE from "three";
import {
  box,
  cyl,
  cone,
  extrudeShape,
  lathe,
  sph,
  tor,
  type CatalogMaterialPalette,
} from "./builderUtils";

export function buildFurnitureOrHousehold(
  shape: string,
  g: THREE.Group,
  p: CatalogMaterialPalette
): boolean {
  switch (shape) {
    // ================= FURNITURE (20) =================
    case "chair": {
      box(g, [1.28, 0.12, 1.18], [0, 0, 0], p.walnut);
      box(g, [1.14, 0.09, 1.04], [0, 0.09, 0.03], p.fabricOatmeal);
      for (const x of [-0.52, 0.52]) {
        cyl(g, 0.042, 0.046, 1.05, [x, 0.52, -0.52], p.walnut, [-0.12, 0, 0]);
        for (const z of [-0.46, 0.46]) {
          cyl(g, 0.042, 0.028, 0.88, [x, -0.45, z], p.walnut);
        }
        cyl(g, 0.02, 0.02, 0.88, [x, -0.48, 0], p.walnut, [Math.PI / 2, 0, 0]);
      }
      box(g, [1.18, 0.16, 0.08], [0, 0.96, -0.58], p.walnut, [-0.12, 0, 0]);
      for (const x of [-0.3, -0.1, 0.1, 0.3]) {
        cyl(g, 0.02, 0.022, 0.88, [x, 0.48, -0.53], p.walnut, [-0.12, 0, 0]);
      }
      return true;
    }

    case "sofa": {
      box(g, [2.2, 0.28, 0.96], [0, -0.18, 0], p.fabricSage);
      box(g, [2.2, 0.62, 0.22], [0, 0.14, -0.39], p.fabricSage);
      for (const x of [-0.98, 0.98]) {
        box(g, [0.24, 0.48, 0.96], [x, 0.04, 0], p.fabricSage);
        for (const z of [-0.36, 0.36]) {
          cyl(g, 0.04, 0.028, 0.24, [x, -0.42, z], p.walnut);
        }
      }
      for (const x of [-0.56, 0, 0.56]) {
        box(g, [0.54, 0.14, 0.72], [x, -0.01, 0.08], p.fabricOatmeal);
        box(g, [0.52, 0.36, 0.16], [x, 0.24, -0.2], p.fabricSage, [-0.14, 0, 0]);
      }
      return true;
    }

    case "dining_table": {
      box(g, [2.1, 0.09, 1.18], [0, 0.36, 0], p.walnut);
      box(g, [1.84, 0.1, 0.94], [0, 0.27, 0], p.darkWood);
      for (const x of [-0.88, 0.88]) {
        for (const z of [-0.44, 0.44]) {
          cyl(g, 0.048, 0.032, 0.9, [x, -0.12, z], p.walnut);
        }
      }
      return true;
    }

    case "coffee_table": {
      cyl(g, 0.88, 0.88, 0.07, [0, 0.2, 0], p.oak, undefined, 36);
      cyl(g, 0.74, 0.74, 0.04, [0, -0.14, 0], p.walnut, undefined, 36);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        cyl(
          g,
          0.035,
          0.025,
          0.62,
          [Math.cos(a) * 0.62, -0.11, Math.sin(a) * 0.62],
          p.walnut,
          [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]
        );
      }
      return true;
    }

    case "sectional_sofa": {
      box(g, [2.1, 0.28, 0.9], [0, -0.16, -0.35], p.fabricSlate);
      box(g, [0.85, 0.28, 1.65], [0.62, -0.16, 0.05], p.fabricSlate);
      box(g, [2.1, 0.56, 0.2], [0, 0.14, -0.72], p.fabricSlate);
      box(g, [0.22, 0.44, 0.9], [-0.94, 0.04, -0.35], p.fabricSlate);
      box(g, [0.22, 0.44, 1.65], [0.95, 0.04, 0.05], p.fabricSlate);
      box(g, [1.7, 0.12, 0.66], [-0.08, 0.02, -0.3], p.cream);
      box(g, [0.7, 0.12, 0.76], [0.58, 0.02, 0.42], p.cream);
      box(g, [0.36, 0.28, 0.14], [-0.55, 0.2, -0.48], p.fabricCrimson, [-0.2, 0.2, 0]);
      return true;
    }

    case "bookshelf": {
      for (const x of [-0.62, 0.62]) {
        box(g, [0.06, 1.9, 0.48], [x, 0, 0], p.oak);
      }
      box(g, [1.3, 1.9, 0.04], [0, 0, -0.22], p.darkWood);
      for (const y of [-0.88, -0.44, 0, 0.44, 0.88]) {
        box(g, [1.22, 0.05, 0.46], [0, y, 0], p.oak);
      }
      // Decor & books
      for (let i = 0; i < 4; i++) {
        box(g, [0.09, 0.3, 0.28], [-0.42 + i * 0.1, 0.62, 0.02], i % 2 === 0 ? p.cobalt : p.rubyRed);
      }
      lathe(g, [[0.08, 0], [0.12, 0.12], [0.06, 0.26], [0.08, 0.3]], [0.3, 0.03, 0.02], p.terracotta);
      box(g, [0.42, 0.28, 0.28], [0.22, -0.28, 0.02], p.fabricNavy);
      return true;
    }

    case "bed": {
      box(g, [1.62, 0.22, 2.05], [0, -0.25, 0.05], p.walnut);
      box(g, [1.66, 0.96, 0.12], [0, 0.22, -0.94], p.fabricSlate);
      box(g, [1.52, 0.24, 1.92], [0, -0.04, 0.05], p.matteWhite);
      box(g, [1.56, 0.12, 1.18], [0, 0.06, 0.4], p.fabricSage);
      for (const x of [-0.38, 0.38]) {
        box(g, [0.58, 0.14, 0.36], [x, 0.14, -0.68], p.cream, [0.2, 0, 0]);
      }
      for (const x of [-0.72, 0.72]) {
        for (const z of [-0.88, 0.96]) {
          cyl(g, 0.04, 0.03, 0.2, [x, -0.44, z], p.darkWood);
        }
      }
      return true;
    }

    case "study_desk": {
      box(g, [1.95, 0.08, 0.96], [0, 0.36, 0], p.walnut);
      box(g, [0.56, 0.62, 0.86], [0.62, 0.02, 0], p.walnut);
      for (const y of [0.16, -0.1]) {
        box(g, [0.5, 0.22, 0.04], [0.62, y, 0.44], p.darkWood);
        box(g, [0.14, 0.03, 0.04], [0.62, y, 0.47], p.brass);
      }
      for (const z of [-0.38, 0.38]) {
        box(g, [0.06, 0.76, 0.06], [-0.86, -0.04, z], p.iron);
      }
      box(g, [0.06, 0.06, 0.82], [-0.86, -0.4, 0], p.iron);
      return true;
    }

    case "office_chair": {
      cyl(g, 0.045, 0.045, 0.34, [0, -0.34, 0], p.chrome);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        box(
          g,
          [0.44, 0.045, 0.06],
          [Math.cos(a) * 0.22, -0.48, Math.sin(a) * 0.22],
          p.aluminum,
          [0, -a, 0]
        );
        cyl(g, 0.035, 0.035, 0.04, [Math.cos(a) * 0.42, -0.54, Math.sin(a) * 0.42], p.rubber, [
          0,
          0,
          Math.PI / 2,
        ]);
      }
      box(g, [0.76, 0.12, 0.72], [0, -0.1, 0.04], p.leatherBlack);
      box(g, [0.09, 0.56, 0.07], [0, 0.16, -0.34], p.iron, [-0.15, 0, 0]);
      box(g, [0.7, 0.78, 0.09], [0, 0.46, -0.32], p.fabricSlate, [-0.1, 0, 0]);
      for (const x of [-0.42, 0.42]) {
        box(g, [0.06, 0.24, 0.06], [x, 0.04, 0.04], p.iron);
        box(g, [0.08, 0.05, 0.36], [x, 0.18, 0.06], p.rubber);
      }
      return true;
    }

    case "wardrobe": {
      box(g, [1.28, 1.95, 0.68], [0, 0, 0], p.walnut);
      box(g, [1.34, 0.08, 0.74], [0, 0.98, 0], p.darkWood);
      box(g, [0.58, 1.72, 0.05], [-0.31, 0.02, 0.35], p.oak);
      box(g, [0.58, 1.72, 0.05], [0.31, 0.02, 0.35], p.oak);
      box(g, [0.03, 0.28, 0.04], [-0.08, 0.05, 0.39], p.brass);
      box(g, [0.03, 0.28, 0.04], [0.08, 0.05, 0.39], p.brass);
      return true;
    }

    case "armchair": {
      box(g, [1.02, 0.34, 0.94], [0, -0.18, 0.04], p.leatherCognac);
      box(g, [1.02, 0.78, 0.22], [0, 0.24, -0.36], p.leatherCognac, [-0.12, 0, 0]);
      for (const x of [-0.42, 0.42]) {
        box(g, [0.18, 0.46, 0.88], [x, 0.08, 0], p.leatherCognac);
        for (const z of [-0.36, 0.36]) {
          cyl(g, 0.04, 0.025, 0.24, [x, -0.44, z], p.darkWood);
        }
      }
      box(g, [0.74, 0.16, 0.72], [0, 0.04, 0.06], p.leatherCognac);
      return true;
    }

    case "ottoman": {
      cyl(g, 0.64, 0.6, 0.42, [0, 0.04, 0], p.fabricNavy, undefined, 32);
      cyl(g, 0.56, 0.56, 0.12, [0, -0.22, 0], p.walnut, undefined, 32);
      sph(g, 0.045, [0, 0.24, 0], p.gold);
      for (const a of [0.8, 2.35, 3.9, 5.5]) {
        sph(g, 0.04, [Math.cos(a) * 0.28, 0.24, Math.sin(a) * 0.28], p.gold);
      }
      return true;
    }

    case "bar_stool": {
      cyl(g, 0.42, 0.4, 0.1, [0, 0.56, 0], p.walnut, undefined, 28);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        cyl(
          g,
          0.028,
          0.022,
          1.25,
          [Math.cos(a) * 0.34, -0.08, Math.sin(a) * 0.34],
          p.iron,
          [Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1]
        );
      }
      tor(g, 0.34, 0.022, [0, -0.22, 0], p.chrome, [Math.PI / 2, 0, 0]);
      return true;
    }

    case "nightstand": {
      box(g, [0.95, 0.92, 0.76], [0, 0.04, 0], p.oak);
      for (const y of [0.24, -0.2]) {
        box(g, [0.84, 0.34, 0.05], [0, y, 0.39], p.walnut);
        cyl(g, 0.038, 0.038, 0.05, [0, y, 0.44], p.brass, [Math.PI / 2, 0, 0]);
      }
      for (const x of [-0.38, 0.38]) {
        for (const z of [-0.3, 0.3]) {
          cyl(g, 0.036, 0.024, 0.22, [x, -0.5, z], p.walnut);
        }
      }
      return true;
    }

    case "tv_console": {
      box(g, [2.2, 0.48, 0.68], [0, -0.02, 0], p.walnut);
      for (const x of [-0.72, 0.72]) {
        box(g, [0.68, 0.4, 0.04], [x, -0.02, 0.35], p.oak);
      }
      box(g, [0.68, 0.04, 0.64], [0, -0.02, 0.02], p.darkWood);
      for (const x of [-0.92, 0.92]) {
        for (const z of [-0.24, 0.24]) {
          cyl(g, 0.03, 0.02, 0.24, [x, -0.36, z], p.brass);
        }
      }
      return true;
    }

    case "rocking_chair": {
      box(g, [0.9, 0.1, 0.86], [0, -0.06, 0], p.oak);
      box(g, [0.88, 0.88, 0.08], [0, 0.44, -0.44], p.walnut, [-0.15, 0, 0]);
      for (const x of [-0.4, 0.4]) {
        box(g, [0.08, 0.06, 0.78], [x, 0.24, -0.04], p.oak);
        cyl(g, 0.028, 0.028, 0.44, [x, -0.3, 0.32], p.walnut);
        cyl(g, 0.028, 0.028, 0.44, [x, -0.3, -0.32], p.walnut);
        tor(g, 0.72, 0.034, [x, 0.16, 0], p.darkWood, [0, Math.PI / 2, Math.PI * 1.15], 1.6);
      }
      return true;
    }

    case "wooden_bench": {
      box(g, [2.15, 0.12, 0.72], [0, 0.16, 0], p.oak);
      for (const x of [-0.82, 0.82]) {
        box(g, [0.08, 0.68, 0.08], [x, -0.2, 0.24], p.iron, [0.22, 0, 0]);
        box(g, [0.08, 0.68, 0.08], [x, -0.2, -0.24], p.iron, [-0.22, 0, 0]);
        box(g, [0.08, 0.06, 0.64], [x, -0.48, 0], p.iron);
      }
      return true;
    }

    case "coat_stand": {
      cyl(g, 0.04, 0.06, 1.85, [0, 0.05, 0], p.walnut);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        cyl(
          g,
          0.035,
          0.025,
          0.56,
          [Math.cos(a) * 0.24, -0.74, Math.sin(a) * 0.24],
          p.walnut,
          [Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85]
        );
      }
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const y = i % 2 === 0 ? 0.84 : 0.68;
        cyl(
          g,
          0.02,
          0.024,
          0.26,
          [Math.cos(a) * 0.11, y, Math.sin(a) * 0.11],
          p.brass,
          [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]
        );
      }
      return true;
    }

    case "dresser": {
      box(g, [1.1, 1.56, 0.66], [0, 0.02, 0], p.oak);
      for (let i = 0; i < 4; i++) {
        const y = -0.48 + i * 0.34;
        box(g, [0.98, 0.28, 0.05], [0, y, 0.34], p.walnut);
        box(g, [0.22, 0.03, 0.04], [0, y, 0.38], p.brass);
      }
      for (const x of [-0.46, 0.46]) {
        for (const z of [-0.25, 0.25]) {
          cyl(g, 0.035, 0.024, 0.18, [x, -0.82, z], p.darkWood);
        }
      }
      return true;
    }

    case "side_table": {
      cyl(g, 0.68, 0.68, 0.05, [0, 0.42, 0], p.glass, undefined, 36);
      tor(g, 0.68, 0.02, [0, 0.42, 0], p.brass, [Math.PI / 2, 0, 0]);
      cyl(g, 0.04, 0.04, 0.88, [0, -0.02, 0], p.walnut);
      cyl(g, 0.38, 0.42, 0.07, [0, -0.44, 0], p.marble, undefined, 32);
      return true;
    }

    // ================= HOUSEHOLD (20) =================
    case "lamp": {
      cyl(g, 0.5, 0.56, 0.1, [0, -0.8, 0], p.walnut, undefined, 36);
      cyl(g, 0.038, 0.04, 1.4, [-0.2, -0.08, 0], p.brass, [0, 0, -0.2]);
      cone(g, 0.48, 0.52, [0.18, 0.5, 0], p.iron, [0, 0, 0.38]);
      sph(g, 0.13, [0.24, 0.32, 0], p.glowWarm);
      return true;
    }

    case "kettle": {
      cyl(g, 0.52, 0.54, 0.08, [0, -0.56, 0], p.iron, undefined, 32);
      lathe(
        g,
        [
          [0.01, -0.48],
          [0.44, -0.48],
          [0.48, 0.05],
          [0.34, 0.46],
          [0.3, 0.54],
          [0, 0.56],
        ],
        [0, 0, 0],
        p.steel
      );
      tor(g, 0.24, 0.038, [-0.42, 0.04, 0], p.rubber, undefined, Math.PI * 1.15);
      cyl(g, 0.045, 0.065, 0.44, [0.46, 0.18, 0], p.steel, [0, 0, -0.68]);
      cyl(g, 0.08, 0.08, 0.07, [0, 0.6, 0], p.rubber);
      return true;
    }

    case "toaster": {
      box(g, [1.25, 0.72, 0.78], [0, -0.04, 0], p.cream);
      box(g, [1.29, 0.08, 0.82], [0, -0.38, 0], p.chrome);
      box(g, [0.92, 0.08, 0.14], [0, 0.34, -0.18], p.iron);
      box(g, [0.92, 0.08, 0.14], [0, 0.34, 0.18], p.iron);
      box(g, [0.84, 0.16, 0.09], [0, 0.42, -0.18], p.oak);
      box(g, [0.1, 0.08, 0.14], [0.66, 0.14, 0], p.chrome);
      cyl(g, 0.08, 0.08, 0.06, [0.64, -0.12, 0.22], p.chrome, [0, 0, Math.PI / 2]);
      return true;
    }

    case "blender": {
      cyl(g, 0.38, 0.46, 0.48, [0, -0.46, 0], p.steel, undefined, 28);
      cyl(g, 0.09, 0.09, 0.06, [0, -0.46, 0.42], p.iron, [Math.PI / 2, 0, 0]);
      cyl(g, 0.44, 0.34, 0.92, [0, 0.22, 0], p.glass, undefined, 28);
      cyl(g, 0.46, 0.45, 0.09, [0, 0.72, 0], p.rubber, undefined, 28);
      box(g, [0.06, 0.56, 0.22], [0.48, 0.28, 0], p.iron);
      return true;
    }

    case "coffee_maker": {
      box(g, [0.95, 1.32, 0.92], [0, -0.06, -0.08], p.steel);
      box(g, [1.02, 0.14, 0.45], [0, -0.65, 0.32], p.iron);
      box(g, [0.88, 0.34, 0.42], [0, 0.44, 0.32], p.iron);
      cyl(g, 0.12, 0.1, 0.16, [0, 0.24, 0.38], p.chrome);
      cyl(g, 0.03, 0.03, 0.32, [0, 0.22, 0.56], p.rubber, [Math.PI / 2, 0, 0]);
      cyl(g, 0.18, 0.16, 0.26, [0, -0.44, 0.36], p.matteWhite);
      return true;
    }

    case "vacuum": {
      box(g, [0.76, 0.12, 0.36], [0, -0.78, 0.12], p.iron);
      cyl(g, 0.04, 0.04, 1.38, [0, -0.08, -0.02], p.chrome, [-0.18, 0, 0]);
      cyl(g, 0.18, 0.16, 0.42, [0, 0.42, 0.02], p.rubyRed, [-0.18, 0, 0]);
      cyl(g, 0.14, 0.14, 0.22, [0, 0.68, 0.06], p.glass, [-0.18, 0, 0]);
      box(g, [0.08, 0.24, 0.16], [0, 0.58, -0.18], p.iron);
      return true;
    }

    case "air_fryer": {
      cyl(g, 0.54, 0.58, 1.15, [0, -0.02, 0], p.iron, undefined, 32);
      cyl(g, 0.54, 0.54, 0.12, [0, 0.56, 0], p.cobalt, undefined, 32);
      box(g, [0.56, 0.42, 0.18], [0, -0.22, 0.52], p.steel);
      box(g, [0.12, 0.28, 0.2], [0, -0.2, 0.68], p.chrome);
      return true;
    }

    case "frying_pan": {
      cyl(g, 0.72, 0.62, 0.18, [-0.28, 0, 0], p.iron, undefined, 36);
      cyl(g, 0.68, 0.58, 0.16, [-0.28, 0.03, 0], p.rubber, undefined, 36);
      box(g, [0.85, 0.06, 0.11], [0.72, 0.12, 0], p.steel, [0, 0, 0.2]);
      return true;
    }

    case "cooking_pot": {
      cyl(g, 0.66, 0.62, 0.72, [0, -0.1, 0], p.steel, undefined, 36);
      lathe(g, [[0.01, 0.2], [0.4, 0.16], [0.68, 0]], [0, 0.26, 0], p.steel);
      cyl(g, 0.1, 0.12, 0.12, [0, 0.5, 0], p.rubber);
      for (const x of [-0.74, 0.74]) {
        tor(g, 0.12, 0.03, [x, 0.08, 0], p.rubber, [Math.PI / 2, 0, 0]);
      }
      return true;
    }

    case "ceramic_mug": {
      lathe(
        g,
        [
          [0, -0.45],
          [0.36, -0.45],
          [0.42, 0.05],
          [0.4, 0.45],
          [0.34, 0.45],
          [0.32, -0.36],
          [0, -0.36],
        ],
        [-0.08, 0, 0],
        p.fabricSage
      );
      tor(g, 0.24, 0.048, [0.36, 0.02, 0], p.cream, undefined, Math.PI * 1.15);
      return true;
    }

    case "water_pitcher": {
      lathe(
        g,
        [
          [0, -0.6],
          [0.42, -0.6],
          [0.46, 0],
          [0.34, 0.5],
          [0.38, 0.62],
        ],
        [0, 0, 0],
        p.glass
      );
      cyl(g, 0.36, 0.34, 0.08, [0, 0.65, 0], p.oak);
      tor(g, 0.26, 0.036, [0.42, 0.08, 0], p.glass, undefined, Math.PI);
      return true;
    }

    case "vase": {
      lathe(
        g,
        [
          [0, -0.7],
          [0.34, -0.7],
          [0.54, -0.22],
          [0.48, 0.22],
          [0.24, 0.54],
          [0.3, 0.7],
        ],
        [0, 0, 0],
        p.terracotta,
        undefined,
        36
      );
      cyl(g, 0.025, 0.03, 0.65, [0.06, 0.9, 0], p.emerald, [0, 0, -0.15]);
      return true;
    }

    case "pedal_bin": {
      cyl(g, 0.46, 0.44, 1.12, [0, 0, 0], p.steel, undefined, 32);
      sph(g, 0.46, [0, 0.56, 0], p.steel, [1, 0.34, 1]);
      box(g, [0.22, 0.05, 0.16], [0, -0.52, 0.46], p.iron);
      return true;
    }

    case "broom": {
      cyl(g, 0.035, 0.035, 1.48, [0, 0.16, 0], p.oak);
      box(g, [0.56, 0.1, 0.16], [0, -0.56, 0], p.walnut);
      box(g, [0.52, 0.24, 0.12], [0, -0.72, 0], p.cream);
      return true;
    }

    case "steam_iron": {
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.7, -0.26);
          s.lineTo(0.86, -0.26);
          s.lineTo(0.68, -0.18);
          s.lineTo(-0.7, -0.18);
          s.closePath();
        },
        0.58,
        0.03,
        [0, 0, 0],
        p.steel
      );
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.68, -0.18);
          s.lineTo(0.7, -0.18);
          s.quadraticCurveTo(0.32, 0.28, -0.22, 0.28);
          s.lineTo(-0.66, 0.28);
          s.closePath();
        },
        0.5,
        0.04,
        [0, 0, 0],
        p.cobalt
      );
      box(g, [0.68, 0.1, 0.18], [-0.28, 0.36, 0], p.matteWhite);
      return true;
    }

    case "hanger": {
      box(g, [0.88, 0.07, 0.06], [-0.36, 0.02, 0], p.oak, [0, 0, 0.32]);
      box(g, [0.88, 0.07, 0.06], [0.36, 0.02, 0], p.oak, [0, 0, -0.32]);
      cyl(g, 0.022, 0.022, 1.44, [0, -0.18, 0], p.oak, [0, 0, Math.PI / 2]);
      tor(g, 0.1, 0.02, [0, 0.28, 0], p.chrome, undefined, Math.PI * 1.45);
      return true;
    }

    case "wall_clock": {
      cyl(g, 0.84, 0.84, 0.12, [0, 0, 0], p.walnut, [Math.PI / 2, 0, 0], 40);
      cyl(g, 0.74, 0.74, 0.14, [0, 0, 0], p.cream, [Math.PI / 2, 0, 0], 40);
      box(g, [0.04, 0.44, 0.03], [0.1, 0.16, 0.09], p.iron, [0, 0, -0.45]);
      box(g, [0.05, 0.32, 0.03], [-0.1, 0.06, 0.09], p.brass, [0, 0, 0.9]);
      return true;
    }

    case "candle": {
      cyl(g, 0.42, 0.42, 0.72, [0, -0.1, 0], p.glass, undefined, 32);
      cyl(g, 0.36, 0.36, 0.56, [0, -0.14, 0], p.cream, undefined, 28);
      cyl(g, 0.015, 0.015, 0.12, [0, 0.2, 0], p.iron);
      cone(g, 0.06, 0.16, [0, 0.32, 0], p.glowWarm);
      return true;
    }

    case "laundry_basket": {
      lathe(
        g,
        [
          [0, -0.58],
          [0.44, -0.58],
          [0.58, 0.54],
          [0.54, 0.54],
          [0.42, -0.5],
          [0, -0.5],
        ],
        [0, 0, 0],
        p.oak,
        undefined,
        28
      );
      tor(g, 0.56, 0.04, [0, 0.54, 0], p.leatherCognac, [Math.PI / 2, 0, 0]);
      return true;
    }

    case "knife_block": {
      box(g, [0.48, 0.88, 0.62], [0, -0.14, 0], p.oak, [0.35, 0, 0]);
      for (let i = 0; i < 4; i++) {
        const y = 0.25 + (i % 2) * 0.08;
        const x = -0.12 + i * 0.08;
        box(g, [0.03, 0.24, 0.09], [x, y + 0.14, 0.14 + (i % 2) * 0.08], p.darkWood, [0.35, 0, 0]);
        box(g, [0.02, 0.14, 0.08], [x, y, 0.1 + (i % 2) * 0.08], p.chrome, [0.35, 0, 0]);
      }
      return true;
    }

    default:
      return false;
  }
}
