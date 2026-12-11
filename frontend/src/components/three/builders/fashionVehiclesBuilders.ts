import * as THREE from "three";
import {
  box,
  cone,
  cyl,
  extrudeShape,
  lathe,
  sph,
  tor,
  type CatalogMaterialPalette,
} from "./builderUtils";

export function buildFashionOrVehicle(
  shape: string,
  g: THREE.Group,
  p: CatalogMaterialPalette
): boolean {
  switch (shape) {
    // ================= FASHION (20) =================
    case "sneaker": {
      // Contoured outsole, sculpted white EVA midsole, organic white knit/leather upper, collar & laces
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.96, -0.42);
          s.lineTo(0.68, -0.43);
          s.quadraticCurveTo(0.95, -0.4, 1.07, -0.29);
          s.lineTo(1.04, -0.24);
          s.lineTo(-0.98, -0.32);
          s.closePath();
        },
        0.48,
        0.09,
        [0, 0, 0],
        p.gumSole
      );
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.97, -0.34);
          s.lineTo(1.04, -0.24);
          s.quadraticCurveTo(1.04, -0.16, 0.94, -0.14);
          s.lineTo(-0.93, -0.07);
          s.closePath();
        },
        0.45,
        0.11,
        [0, 0, 0],
        p.matteWhite
      );
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.9, -0.1);
          s.lineTo(0.94, -0.18);
          s.quadraticCurveTo(1.05, -0.08, 0.9, 0.01);
          s.quadraticCurveTo(0.7, 0.09, 0.44, 0.13);
          s.lineTo(-0.04, 0.36);
          s.quadraticCurveTo(-0.16, 0.42, -0.25, 0.36);
          s.quadraticCurveTo(-0.45, 0.25, -0.66, 0.27);
          s.quadraticCurveTo(-0.82, 0.29, -0.9, 0.42);
          s.closePath();
        },
        0.32,
        0.14,
        [0, 0, 0],
        p.matteWhite
      );
      tor(g, 0.2, 0.068, [-0.56, 0.36, 0], p.matteWhite, [Math.PI / 2, 0, 0]);
      cyl(g, 0.17, 0.16, 0.1, [-0.56, 0.35, 0], p.fabricSlate);
      box(g, [0.18, 0.36, 0.26], [-0.14, 0.36, 0], p.cream, [0, 0, 0.52]);
      for (const x of [0.34, 0.22, 0.1, -0.02]) {
        cyl(g, 0.018, 0.018, 0.32, [x, 0.28 + (0.34 - x) * 0.46, 0], p.matteWhite, [
          Math.PI / 2,
          0.2,
          0,
        ]);
        cyl(g, 0.018, 0.018, 0.32, [x, 0.28 + (0.34 - x) * 0.46, 0], p.matteWhite, [
          Math.PI / 2,
          -0.2,
          0,
        ]);
      }
      return true;
    }

    case "ankle_boot": {
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.88, -0.45);
          s.lineTo(-0.34, -0.45);
          s.lineTo(-0.34, -0.34);
          s.lineTo(0.84, -0.36);
          s.lineTo(0.88, -0.42);
          s.lineTo(-0.88, -0.3);
          s.closePath();
        },
        0.46,
        0.05,
        [0, 0, 0],
        p.rubber
      );
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.84, -0.3);
          s.lineTo(0.84, -0.3);
          s.quadraticCurveTo(0.95, -0.15, 0.72, 0.02);
          s.lineTo(0.08, 0.16);
          s.lineTo(-0.08, 0.74);
          s.lineTo(-0.84, 0.74);
          s.closePath();
        },
        0.4,
        0.1,
        [0, 0, 0],
        p.leatherCognac
      );
      box(g, [0.34, 0.48, 0.44], [-0.46, 0.44, 0], p.iron);
      return true;
    }

    case "heel_shoe": {
      box(g, [0.16, 0.64, 0.22], [-0.58, -0.16, 0], p.rubyRed);
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.7, 0.16);
          s.quadraticCurveTo(-0.2, -0.1, 0.22, -0.42);
          s.lineTo(0.88, -0.42);
          s.quadraticCurveTo(0.92, -0.22, 0.56, -0.18);
          s.lineTo(-0.12, 0.04);
          s.lineTo(-0.62, 0.36);
          s.closePath();
        },
        0.34,
        0.06,
        [0, 0, 0],
        p.rubyRed
      );
      return true;
    }

    case "skate_shoe": {
      box(g, [1.85, 0.24, 0.76], [0, -0.32, 0], p.matteWhite);
      box(g, [1.88, 0.05, 0.78], [0, -0.22, 0], p.iron);
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.86, -0.2);
          s.lineTo(0.84, -0.2);
          s.quadraticCurveTo(0.92, 0.02, 0.56, 0.08);
          s.lineTo(-0.12, 0.32);
          s.lineTo(-0.82, 0.34);
          s.closePath();
        },
        0.5,
        0.09,
        [0, 0, 0],
        p.cream
      );
      box(g, [0.68, 0.08, 0.68], [0.02, 0.14, 0], p.fabricNavy, [0, 0, -0.38]);
      return true;
    }

    case "jacket": {
      box(g, [1.14, 1.38, 0.44], [0, 0, 0], p.emerald);
      box(g, [0.4, 1.34, 0.46], [0, 0, 0.02], p.emerald);
      cyl(g, 0.24, 0.26, 0.16, [0, 0.72, 0], p.cream);
      for (const s of [-1, 1]) {
        cyl(g, 0.17, 0.14, 1.18, [s * 0.74, 0.08, 0], p.cream, [0, 0, s * 0.32]);
        cyl(g, 0.15, 0.15, 0.14, [s * 0.9, -0.44, 0], p.emerald, [0, 0, s * 0.32]);
      }
      for (const y of [-0.4, -0.14, 0.12, 0.38]) {
        sph(g, 0.036, [0, y, 0.25], p.brass);
      }
      return true;
    }

    case "hoodie": {
      box(g, [1.18, 1.34, 0.48], [0, -0.06, 0], p.fabricSlate);
      for (const s of [-1, 1]) {
        cyl(g, 0.18, 0.15, 1.15, [s * 0.76, 0.04, 0], p.fabricSlate, [0, 0, s * 0.34]);
      }
      box(g, [0.66, 0.36, 0.08], [0, -0.42, 0.25], p.fabricSlate);
      sph(g, 0.38, [0, 0.74, -0.06], p.fabricSlate, [1, 1.1, 1]);
      for (const x of [-0.1, 0.1]) {
        cyl(g, 0.018, 0.018, 0.42, [x, 0.42, 0.26], p.matteWhite);
      }
      return true;
    }

    case "fedora_hat": {
      cyl(g, 0.92, 0.96, 0.06, [0, -0.18, 0], p.iron, undefined, 40);
      cyl(g, 0.44, 0.52, 0.56, [0, 0.12, 0], p.iron, undefined, 32);
      cyl(g, 0.51, 0.52, 0.12, [0, -0.1, 0], p.leatherBlack, undefined, 32);
      return true;
    }

    case "baseball_cap": {
      sph(g, 0.58, [0, 0, -0.06], p.fabricNavy, [1, 0.88, 1.05]);
      box(g, [0.84, 0.05, 0.56], [0, -0.12, 0.48], p.fabricNavy, [0.08, 0, 0]);
      sph(g, 0.045, [0, 0.5, -0.06], p.cream);
      return true;
    }

    case "handbag": {
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.74, -0.52);
          s.lineTo(0.74, -0.52);
          s.lineTo(0.58, 0.42);
          s.lineTo(-0.58, 0.42);
          s.closePath();
        },
        0.42,
        0.04,
        [0, -0.08, 0],
        p.leatherCognac
      );
      for (const z of [-0.14, 0.14]) {
        tor(g, 0.26, 0.036, [0, 0.4, z], p.leatherCognac, undefined, Math.PI);
      }
      box(g, [0.16, 0.12, 0.06], [0, 0.18, 0.24], p.gold);
      return true;
    }

    case "backpack": {
      box(g, [1.06, 1.38, 0.56], [0, 0, 0], p.fabricSlate);
      sph(g, 0.52, [0, 0.66, 0], p.fabricSlate, [1.02, 0.5, 0.54]);
      box(g, [0.84, 0.64, 0.18], [0, -0.24, 0.34], p.iron);
      box(g, [0.86, 0.04, 0.04], [0, 0.08, 0.44], p.leatherCognac);
      tor(g, 0.16, 0.035, [0, 0.88, 0], p.leatherCognac, undefined, Math.PI);
      return true;
    }

    case "sunglasses": {
      for (const s of [-1, 1]) {
        box(g, [0.58, 0.38, 0.07], [s * 0.38, 0, 0.28], p.leatherCognac);
        box(g, [0.48, 0.3, 0.08], [s * 0.38, 0, 0.28], p.glassDark);
        box(g, [0.05, 0.06, 1.15], [s * 0.68, 0.08, -0.28], p.leatherCognac);
      }
      box(g, [0.22, 0.07, 0.06], [0, 0.06, 0.28], p.brass);
      return true;
    }

    case "wristwatch": {
      cyl(g, 0.46, 0.46, 0.16, [0, 0, 0], p.steel, [Math.PI / 2, 0, 0], 36);
      cyl(g, 0.38, 0.38, 0.18, [0, 0, 0], p.cobalt, [Math.PI / 2, 0, 0], 36);
      cyl(g, 0.05, 0.05, 0.1, [0.48, 0, 0], p.steel, [0, 0, Math.PI / 2]);
      box(g, [0.38, 0.62, 0.08], [0, 0.68, -0.02], p.aluminum);
      box(g, [0.38, 0.62, 0.08], [0, -0.68, -0.02], p.aluminum);
      box(g, [0.03, 0.24, 0.03], [0, 0.1, 0.1], p.gold);
      box(g, [0.18, 0.03, 0.03], [0.08, 0, 0.1], p.gold);
      return true;
    }

    case "knit_beanie": {
      sph(g, 0.56, [0, -0.04, 0], p.amber, [1, 1.18, 1]);
      cyl(g, 0.58, 0.58, 0.28, [0, -0.32, 0], p.amber, undefined, 32);
      sph(g, 0.16, [0, 0.64, 0], p.cream);
      return true;
    }

    case "leather_belt": {
      cyl(g, 0.66, 0.66, 0.26, [0, 0, 0], p.leatherCognac, undefined, 36);
      cyl(g, 0.56, 0.56, 0.28, [0, 0, 0], p.leatherBlack, undefined, 36);
      box(g, [0.22, 0.32, 0.1], [0, 0, 0.66], p.brass);
      return true;
    }

    case "gold_ring": {
      tor(g, 0.52, 0.1, [0, -0.08, 0], p.gold, [Math.PI / 2, 0, 0]);
      box(g, [0.34, 0.24, 0.34], [0, 0.42, 0], p.gold);
      sph(g, 0.14, [0, 0.56, 0], p.cobalt);
      return true;
    }

    case "hoop_earrings": {
      for (const s of [-0.42, 0.42]) {
        tor(g, 0.34, 0.06, [s, 0, 0], p.gold, [0, 0.45, 0]);
        cyl(g, 0.02, 0.02, 0.18, [s, 0.38, 0], p.gold);
      }
      return true;
    }

    case "crossbody_bag": {
      box(g, [1.14, 0.78, 0.38], [0, -0.22, 0], p.cream);
      box(g, [1.16, 0.42, 0.42], [0, -0.02, 0.02], p.matteWhite);
      box(g, [0.16, 0.16, 0.06], [0, -0.18, 0.24], p.gold);
      tor(g, 0.62, 0.024, [0, 0.18, 0], p.gold, undefined, Math.PI);
      return true;
    }

    case "leather_gloves": {
      for (const s of [-0.44, 0.44]) {
        box(g, [0.46, 0.72, 0.14], [s, -0.18, 0], p.leatherCognac);
        for (let f = 0; f < 4; f++) {
          cyl(g, 0.045, 0.04, 0.36, [s - 0.15 + f * 0.1, 0.32, 0], p.leatherCognac);
        }
        cyl(g, 0.05, 0.045, 0.28, [s + (s < 0 ? 0.28 : -0.28), 0.02, 0], p.leatherCognac, [
          0,
          0,
          s < 0 ? -0.5 : 0.5,
        ]);
      }
      return true;
    }

    case "eyeglasses": {
      for (const s of [-1, 1]) {
        tor(g, 0.28, 0.024, [s * 0.36, 0, 0.28], p.gold);
        cyl(g, 0.26, 0.26, 0.02, [s * 0.36, 0, 0.28], p.glass, [Math.PI / 2, 0, 0]);
        box(g, [0.03, 0.03, 1.1], [s * 0.65, 0.04, -0.26], p.gold);
      }
      box(g, [0.18, 0.024, 0.03], [0, 0.05, 0.28], p.gold);
      return true;
    }

    case "duffel_bag": {
      cyl(g, 0.44, 0.44, 1.48, [0, -0.08, 0], p.emerald, [0, 0, Math.PI / 2], 28);
      for (const x of [-0.36, 0.36]) {
        tor(g, 0.45, 0.035, [x, -0.08, 0], p.leatherCognac, [0, Math.PI / 2, 0]);
      }
      tor(g, 0.34, 0.035, [0, 0.32, 0], p.leatherCognac, undefined, Math.PI);
      return true;
    }

    // ================= VEHICLES (20) =================
    case "drone": {
      box(g, [0.72, 0.2, 1.02], [0, 0, 0], p.carbon);
      box(g, [0.52, 0.09, 0.78], [0, 0.14, -0.04], p.steel);
      sph(g, 0.15, [0, -0.18, 0.34], p.carbon);
      cyl(g, 0.08, 0.08, 0.06, [0, -0.18, 0.48], p.glassDark, [Math.PI / 2, 0, 0]);
      for (const [x, z, rot] of [
        [0.8, 0.8, -Math.PI / 4],
        [-0.8, 0.8, Math.PI / 4],
        [0.8, -0.8, Math.PI / 4],
        [-0.8, -0.8, -Math.PI / 4],
      ]) {
        box(g, [1.1, 0.06, 0.09], [x * 0.5, 0.02, z * 0.5], p.steel, [0, rot, 0]);
        cyl(g, 0.1, 0.11, 0.1, [x, 0.07, z], p.aluminum);
        box(g, [0.84, 0.014, 0.06], [x, 0.14, z], p.carbon, [0, rot, 0]);
        tor(g, 0.42, 0.018, [x, 0.1, z], p.iron, [Math.PI / 2, 0, 0]);
      }
      return true;
    }

    case "sports_car": {
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-1.05, -0.2);
          s.lineTo(1.08, -0.2);
          s.lineTo(1.06, -0.02);
          s.quadraticCurveTo(0.74, 0.08, 0.34, 0.16);
          s.quadraticCurveTo(0.06, 0.38, -0.34, 0.36);
          s.lineTo(-0.88, 0.14);
          s.lineTo(-1.05, 0.08);
          s.closePath();
        },
        0.84,
        0.04,
        [0, 0, 0],
        p.rubyRed
      );
      box(g, [0.76, 0.2, 0.72], [-0.14, 0.22, 0], p.glassDark);
      box(g, [0.16, 0.04, 0.84], [-0.94, 0.26, 0], p.carbon);
      for (const x of [-0.62, 0.62]) {
        for (const z of [-0.46, 0.46]) {
          cyl(g, 0.22, 0.22, 0.14, [x, -0.22, z], p.rubber, [Math.PI / 2, 0, 0]);
          cyl(g, 0.13, 0.13, 0.16, [x, -0.22, z], p.aluminum, [Math.PI / 2, 0, 0]);
        }
      }
      return true;
    }

    case "motorcycle": {
      for (const x of [-0.66, 0.66]) {
        tor(g, 0.3, 0.08, [x, -0.28, 0], p.rubber);
        cyl(g, 0.22, 0.22, 0.06, [x, -0.28, 0], p.chrome, [Math.PI / 2, 0, 0]);
      }
      box(g, [0.78, 0.34, 0.32], [0, -0.06, 0], p.iron);
      sph(g, 0.24, [0.16, 0.18, 0], p.cobalt, [1.4, 0.8, 0.85]);
      box(g, [0.46, 0.1, 0.26], [-0.36, 0.12, 0], p.leatherCognac);
      cyl(g, 0.03, 0.03, 0.76, [0.54, 0.06, 0], p.chrome, [0, 0, 0.32]);
      box(g, [0.06, 0.05, 0.56], [0.44, 0.42, 0], p.chrome);
      cyl(g, 0.05, 0.05, 0.74, [-0.36, -0.24, 0.18], p.chrome, [0, 0, Math.PI / 2]);
      return true;
    }

    case "bicycle": {
      for (const x of [-0.64, 0.64]) {
        tor(g, 0.34, 0.04, [x, -0.26, 0], p.rubber);
        tor(g, 0.3, 0.016, [x, -0.26, 0], p.aluminum);
      }
      cyl(g, 0.022, 0.022, 0.72, [0, -0.06, 0], p.cobalt, [0, 0, Math.PI / 2]);
      cyl(g, 0.022, 0.022, 0.68, [-0.26, 0.04, 0], p.cobalt, [0, 0, 0.25]);
      cyl(g, 0.022, 0.022, 0.72, [0.46, 0.06, 0], p.cobalt, [0, 0, 0.32]);
      box(g, [0.24, 0.06, 0.14], [-0.34, 0.4, 0], p.leatherCognac);
      box(g, [0.05, 0.04, 0.48], [0.36, 0.42, 0], p.aluminum);
      return true;
    }

    case "airplane": {
      cyl(g, 0.2, 0.18, 1.85, [0, 0, 0], p.matteWhite, [0, 0, Math.PI / 2], 28);
      sph(g, 0.2, [0.92, 0, 0], p.matteWhite, [1.5, 1, 1]);
      box(g, [0.38, 0.04, 1.78], [0.08, -0.04, 0], p.aluminum);
      box(g, [0.24, 0.44, 0.04], [-0.78, 0.26, 0], p.cobalt, [0, 0, 0.35]);
      box(g, [0.2, 0.03, 0.66], [-0.82, 0.04, 0], p.aluminum);
      for (const z of [-0.42, 0.42]) {
        cyl(g, 0.09, 0.09, 0.28, [0.18, -0.14, z], p.steel, [0, 0, Math.PI / 2]);
      }
      return true;
    }

    case "helicopter": {
      sph(g, 0.44, [0.22, 0, 0], p.cobalt, [1.45, 0.9, 0.88]);
      sph(g, 0.34, [0.44, 0.04, 0], p.glassDark, [1.1, 0.8, 0.78]);
      cyl(g, 0.06, 0.1, 1.05, [-0.62, 0.06, 0], p.matteWhite, [0, 0, Math.PI / 2]);
      box(g, [0.06, 1.1, 0.02], [-1.1, 0.18, 0.06], p.iron);
      box(g, [1.9, 0.025, 0.1], [0.16, 0.48, 0], p.iron);
      box(g, [0.1, 0.025, 1.9], [0.16, 0.48, 0], p.iron);
      for (const z of [-0.34, 0.34]) {
        cyl(g, 0.024, 0.024, 1.15, [0.2, -0.48, z], p.steel, [0, 0, Math.PI / 2]);
      }
      return true;
    }

    case "yacht": {
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-1.05, -0.22);
          s.lineTo(0.84, -0.22);
          s.quadraticCurveTo(1.16, -0.08, 1.04, 0.06);
          s.lineTo(-1.02, 0.06);
          s.closePath();
        },
        0.64,
        0.04,
        [0, 0, 0],
        p.matteWhite
      );
      box(g, [1.44, 0.05, 0.58], [0.02, 0.09, 0], p.walnut);
      box(g, [0.92, 0.28, 0.5], [-0.22, 0.24, 0], p.glassDark);
      box(g, [0.76, 0.06, 0.52], [-0.26, 0.39, 0], p.matteWhite);
      return true;
    }

    case "city_bus": {
      box(g, [2.05, 0.78, 0.74], [0, 0.04, 0], p.cobalt);
      box(g, [2.06, 0.36, 0.75], [0, -0.18, 0], p.matteWhite);
      box(g, [1.84, 0.28, 0.76], [0, 0.2, 0], p.glassDark);
      for (const x of [-0.64, 0.64]) {
        for (const z of [-0.38, 0.38]) {
          cyl(g, 0.16, 0.16, 0.1, [x, -0.36, z], p.rubber, [Math.PI / 2, 0, 0]);
        }
      }
      return true;
    }

    case "semi_truck": {
      box(g, [0.95, 0.88, 0.82], [0.46, 0.06, 0], p.iron);
      box(g, [0.48, 0.44, 0.78], [0.84, -0.16, 0], p.iron);
      box(g, [0.06, 0.36, 0.54], [1.08, -0.14, 0], p.chrome);
      box(g, [0.36, 0.28, 0.78], [0.68, 0.22, 0], p.glassDark);
      box(g, [1.24, 0.14, 0.76], [-0.52, -0.26, 0], p.steel);
      for (const z of [-0.42, 0.42]) {
        cyl(g, 0.035, 0.035, 0.86, [0.06, 0.42, z], p.chrome);
        for (const x of [-0.84, -0.44, 0.78]) {
          cyl(g, 0.18, 0.18, 0.14, [x, -0.38, z], p.rubber, [Math.PI / 2, 0, 0]);
        }
      }
      return true;
    }

    case "scooter": {
      for (const x of [-0.62, 0.62]) {
        cyl(g, 0.22, 0.22, 0.12, [x, -0.34, 0], p.rubber, [Math.PI / 2, 0, 0]);
      }
      box(g, [0.88, 0.14, 0.34], [-0.06, -0.24, 0], p.emerald);
      box(g, [0.56, 0.34, 0.4], [-0.46, -0.02, 0], p.emerald);
      box(g, [0.48, 0.12, 0.3], [-0.42, 0.18, 0], p.leatherCognac);
      box(g, [0.16, 0.78, 0.32], [0.46, 0.06, 0], p.emerald, [0, 0, 0.24]);
      sph(g, 0.1, [0.48, 0.44, 0], p.glowWarm);
      return true;
    }

    case "offroad_suv": {
      box(g, [1.72, 0.56, 0.84], [0, -0.06, 0], p.emerald);
      box(g, [1.08, 0.44, 0.8], [-0.14, 0.42, 0], p.emerald);
      box(g, [0.98, 0.3, 0.82], [-0.14, 0.42, 0], p.glassDark);
      box(g, [0.92, 0.06, 0.72], [-0.14, 0.68, 0], p.iron);
      cyl(g, 0.2, 0.2, 0.14, [-0.92, 0.08, 0], p.rubber, [0, 0, Math.PI / 2]);
      for (const x of [-0.58, 0.58]) {
        for (const z of [-0.44, 0.44]) {
          cyl(g, 0.24, 0.24, 0.16, [x, -0.36, z], p.rubber, [Math.PI / 2, 0, 0]);
          cyl(g, 0.12, 0.12, 0.17, [x, -0.36, z], p.steel, [Math.PI / 2, 0, 0]);
        }
      }
      return true;
    }

    case "bullet_train": {
      cyl(g, 0.28, 0.28, 1.56, [-0.26, -0.02, 0], p.matteWhite, [0, 0, Math.PI / 2], 24);
      cone(g, 0.28, 0.72, [0.84, -0.06, 0], p.matteWhite, [0, 0, -Math.PI / 2], 24);
      box(g, [1.58, 0.06, 0.58], [-0.22, -0.04, 0], p.cobalt);
      box(g, [1.26, 0.14, 0.57], [-0.24, 0.08, 0], p.glassDark);
      box(g, [2.1, 0.06, 0.64], [0, -0.34, 0], p.steel);
      return true;
    }

    case "tractor": {
      box(g, [1.14, 0.44, 0.52], [0.1, -0.08, 0], p.emerald);
      box(g, [0.64, 0.64, 0.64], [-0.36, 0.42, 0], p.glassDark);
      box(g, [0.7, 0.06, 0.7], [-0.36, 0.76, 0], p.emerald);
      cyl(g, 0.04, 0.04, 0.52, [0.46, 0.36, 0.18], p.iron);
      for (const z of [-0.42, 0.42]) {
        cyl(g, 0.38, 0.38, 0.2, [-0.42, -0.24, z], p.rubber, [Math.PI / 2, 0, 0]);
        cyl(g, 0.22, 0.22, 0.22, [-0.42, -0.24, z], p.amber, [Math.PI / 2, 0, 0]);
        cyl(g, 0.2, 0.2, 0.14, [0.58, -0.4, z * 0.85], p.rubber, [Math.PI / 2, 0, 0]);
      }
      return true;
    }

    case "e_scooter": {
      box(g, [1.08, 0.07, 0.24], [0, -0.38, 0], p.iron);
      cyl(g, 0.03, 0.03, 1.24, [0.46, 0.18, 0], p.carbon, [0, 0, 0.16]);
      box(g, [0.06, 0.05, 0.52], [0.36, 0.78, 0], p.rubber);
      for (const x of [-0.56, 0.56]) {
        cyl(g, 0.14, 0.14, 0.08, [x, -0.42, 0], p.rubber, [Math.PI / 2, 0, 0]);
      }
      return true;
    }

    case "submarine": {
      cyl(g, 0.34, 0.34, 1.54, [0, -0.1, 0], p.amber, [0, 0, Math.PI / 2], 32);
      sph(g, 0.34, [0.77, -0.1, 0], p.amber);
      sph(g, 0.34, [-0.77, -0.1, 0], p.amber);
      box(g, [0.46, 0.36, 0.18], [0.06, 0.34, 0], p.iron);
      cyl(g, 0.025, 0.025, 0.28, [0.06, 0.64, 0], p.steel);
      box(g, [0.06, 0.44, 0.44], [-0.94, -0.1, 0], p.brass);
      return true;
    }

    case "sailboat": {
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.88, -0.56);
          s.lineTo(0.76, -0.56);
          s.quadraticCurveTo(1.06, -0.42, 0.96, -0.32);
          s.lineTo(-0.86, -0.32);
          s.closePath();
        },
        0.52,
        0.04,
        [0, 0, 0],
        p.cobalt
      );
      cyl(g, 0.026, 0.032, 1.48, [0.04, 0.42, 0], p.aluminum);
      extrudeShape(
        g,
        (s) => {
          s.moveTo(0.02, -0.2);
          s.lineTo(-0.78, -0.2);
          s.lineTo(0.02, 1.08);
          s.closePath();
        },
        0.02,
        0,
        [0, 0, 0],
        p.matteWhite
      );
      extrudeShape(
        g,
        (s) => {
          s.moveTo(0.08, -0.2);
          s.lineTo(0.84, -0.24);
          s.lineTo(0.08, 0.96);
          s.closePath();
        },
        0.02,
        0,
        [0, 0, 0],
        p.cream
      );
      return true;
    }

    case "formula_car": {
      box(g, [1.85, 0.14, 0.36], [0, -0.14, 0], p.amber);
      box(g, [0.32, 0.05, 0.98], [0.92, -0.22, 0], p.carbon);
      box(g, [0.22, 0.06, 0.86], [-0.92, 0.14, 0], p.carbon);
      box(g, [0.68, 0.14, 0.72], [-0.14, -0.12, 0], p.amber);
      tor(g, 0.22, 0.03, [0.12, 0.02, 0], p.carbon, [Math.PI / 2, 0, 0], Math.PI);
      for (const x of [-0.68, 0.66]) {
        for (const z of [-0.46, 0.46]) {
          cyl(g, 0.22, 0.22, 0.22, [x, -0.18, z], p.rubber, [Math.PI / 2, 0, 0]);
        }
      }
      return true;
    }

    case "bulldozer": {
      box(g, [1.14, 0.44, 0.68], [-0.16, 0.02, 0], p.amber);
      box(g, [0.64, 0.56, 0.62], [-0.28, 0.48, 0], p.iron);
      box(g, [0.16, 0.68, 1.06], [0.78, -0.12, 0], p.steel, [0, 0, -0.18]);
      for (const z of [-0.42, 0.42]) {
        box(g, [1.26, 0.34, 0.22], [-0.16, -0.3, z], p.iron);
      }
      return true;
    }

    case "rocket": {
      cyl(g, 0.24, 0.24, 1.38, [0, -0.06, 0], p.matteWhite, undefined, 28);
      cone(g, 0.24, 0.48, [0, 0.86, 0], p.matteWhite);
      box(g, [0.54, 0.1, 0.03], [0, 0.18, 0], p.cobalt);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        box(g, [0.28, 0.36, 0.03], [Math.cos(a) * 0.28, -0.58, Math.sin(a) * 0.28], p.rubyRed, [0, -a, 0]);
      }
      cone(g, 0.16, 0.22, [0, -0.84, 0], p.iron);
      return true;
    }

    case "hot_air_balloon": {
      lathe(
        g,
        [
          [0, -0.18],
          [0.2, -0.12],
          [0.64, 0.34],
          [0.54, 0.72],
          [0, 0.88],
        ],
        [0, 0.06, 0],
        p.rubyRed,
        undefined,
        24
      );
      tor(g, 0.64, 0.04, [0, 0.38, 0], p.cream, [Math.PI / 2, 0, 0]);
      box(g, [0.36, 0.28, 0.36], [0, -0.68, 0], p.oak);
      for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
        cyl(g, 0.01, 0.01, 0.42, [x, -0.34, z], p.iron);
      }
      return true;
    }

    default:
      return false;
  }
}
