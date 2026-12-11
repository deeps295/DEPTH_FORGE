import * as THREE from "three";
import {
  box,
  cyl,
  extrudeShape,
  sph,
  tor,
  type CatalogMaterialPalette,
} from "./builderUtils";

export function buildElectronicsOrMechanical(
  shape: string,
  g: THREE.Group,
  p: CatalogMaterialPalette
): boolean {
  switch (shape) {
    // ================= ELECTRONICS (20) =================
    case "camera": {
      box(g, [1.66, 1.0, 0.56], [0, -0.02, -0.04], p.leatherBlack);
      box(g, [1.62, 0.14, 0.54], [0, 0.52, -0.04], p.iron);
      box(g, [0.76, 0.24, 0.48], [0.02, 0.68, -0.04], p.iron);
      box(g, [0.28, 0.94, 0.28], [-0.72, -0.02, 0.22], p.leatherBlack);
      cyl(g, 0.12, 0.12, 0.08, [0.56, 0.62, 0.02], p.aluminum);
      cyl(g, 0.48, 0.5, 0.08, [0.06, -0.02, 0.28], p.chrome, [Math.PI / 2, 0, 0]);
      cyl(g, 0.44, 0.46, 0.48, [0.06, -0.02, 0.52], p.rubber, [Math.PI / 2, 0, 0]);
      tor(g, 0.44, 0.018, [0.06, -0.02, 0.76], p.rubyRed);
      sph(g, 0.35, [0.06, -0.02, 0.74], p.glassDark, [1, 1, 0.24]);
      return true;
    }

    case "ceiling_fan": {
      cyl(g, 0.09, 0.12, 0.16, [0, 0.65, 0], p.brass);
      cyl(g, 0.045, 0.045, 0.44, [0, 0.42, 0], p.iron);
      cyl(g, 0.32, 0.32, 0.22, [0, 0.14, 0], p.brass, undefined, 32);
      sph(g, 0.16, [0, -0.02, 0], p.glowWarm, [1, 0.6, 1]);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        box(
          g,
          [0.95, 0.024, 0.22],
          [Math.cos(a) * 0.68, 0.14, Math.sin(a) * 0.68],
          p.walnut,
          [0.14, -a, 0]
        );
      }
      return true;
    }

    case "pedestal_fan": {
      cyl(g, 0.5, 0.54, 0.08, [0, -0.84, 0], p.iron, undefined, 32);
      cyl(g, 0.045, 0.055, 1.1, [0, -0.26, 0], p.chrome);
      cyl(g, 0.14, 0.14, 0.36, [0, 0.36, -0.1], p.matteWhite, [Math.PI / 2, 0, 0]);
      tor(g, 0.52, 0.02, [0, 0.36, 0.1], p.steel);
      tor(g, 0.34, 0.012, [0, 0.36, 0.1], p.steel);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        box(
          g,
          [0.4, 0.018, 0.16],
          [Math.cos(a) * 0.22, 0.36 + Math.sin(a) * 0.22, 0.1],
          p.skyBlue,
          [0.24, 0, a]
        );
      }
      sph(g, 0.1, [0, 0.36, 0.12], p.cobalt);
      return true;
    }

    case "fridge": {
      box(g, [1.08, 1.85, 0.88], [0, 0, -0.04], p.steel);
      box(g, [0.5, 1.1, 0.08], [-0.26, 0.34, 0.42], p.aluminum);
      box(g, [0.5, 1.1, 0.08], [0.26, 0.34, 0.42], p.aluminum);
      box(g, [1.02, 0.56, 0.08], [0, -0.58, 0.42], p.steel);
      // Tall chrome vertical handles + bottom freezer bar + ice dispenser recess
      cyl(g, 0.022, 0.022, 0.68, [-0.07, 0.36, 0.5], p.chrome);
      cyl(g, 0.022, 0.022, 0.68, [0.07, 0.36, 0.5], p.chrome);
      cyl(g, 0.022, 0.022, 0.64, [0, -0.38, 0.5], p.chrome, [0, 0, Math.PI / 2]);
      box(g, [0.22, 0.34, 0.04], [-0.28, 0.36, 0.47], p.iron);
      return true;
    }

    case "washing_machine": {
      box(g, [1.14, 1.44, 0.96], [0, 0, 0], p.matteWhite);
      box(g, [1.1, 0.24, 0.04], [0, 0.58, 0.49], p.matteWhite);
      box(g, [0.34, 0.14, 0.06], [-0.36, 0.58, 0.5], p.aluminum);
      cyl(g, 0.065, 0.065, 0.06, [0.06, 0.58, 0.51], p.chrome, [Math.PI / 2, 0, 0]);
      box(g, [0.24, 0.1, 0.05], [0.34, 0.58, 0.51], p.iron);
      // Circular glass drum porthole
      cyl(g, 0.4, 0.42, 0.1, [0, -0.08, 0.48], p.chrome, [Math.PI / 2, 0, 0], 36);
      cyl(g, 0.3, 0.3, 0.12, [0, -0.08, 0.49], p.glassDark, [Math.PI / 2, 0, 0], 36);
      return true;
    }

    case "laptop": {
      box(g, [1.56, 0.05, 1.04], [0, -0.32, 0.16], p.aluminum);
      box(g, [1.34, 0.02, 0.52], [0, -0.29, 0.06], p.rubber);
      box(g, [0.44, 0.02, 0.26], [0, -0.29, 0.5], p.steel);
      box(g, [1.56, 0.98, 0.04], [0, 0.14, -0.5], p.aluminum, [-0.25, 0, 0]);
      box(g, [1.46, 0.88, 0.02], [0, 0.14, -0.47], p.glassDark, [-0.25, 0, 0]);
      return true;
    }

    case "smartphone": {
      box(g, [0.76, 1.56, 0.09], [0, 0, 0], p.iron);
      box(g, [0.7, 1.48, 0.03], [0, 0, 0.04], p.glassDark);
      box(g, [0.24, 0.28, 0.04], [-0.18, 0.54, -0.06], p.iron);
      for (const [cx, cy] of [[-0.22, 0.6], [-0.22, 0.48], [-0.12, 0.54]]) {
        cyl(g, 0.042, 0.042, 0.04, [cx, cy, -0.07], p.cobalt, [Math.PI / 2, 0, 0]);
      }
      return true;
    }

    case "monitor": {
      box(g, [1.96, 1.12, 0.06], [0, 0.26, 0.05], p.iron);
      box(g, [1.86, 1.02, 0.02], [0, 0.26, 0.08], p.glassDark);
      box(g, [0.16, 0.58, 0.06], [0, -0.26, -0.04], p.aluminum, [0.18, 0, 0]);
      box(g, [0.68, 0.04, 0.46], [0, -0.54, 0.06], p.aluminum);
      return true;
    }

    case "headphones": {
      tor(g, 0.54, 0.065, [0, 0.18, 0], p.leatherBlack, undefined, Math.PI);
      for (const s of [-1, 1]) {
        cyl(g, 0.026, 0.026, 0.26, [s * 0.54, 0.05, 0], p.aluminum, [0, 0, s * 0.14]);
        cyl(g, 0.26, 0.24, 0.14, [s * 0.54, -0.22, 0], p.iron, [0, 0, Math.PI / 2], 32);
        tor(g, 0.22, 0.07, [s * 0.46, -0.22, 0], p.leatherBlack, [0, Math.PI / 2, 0]);
      }
      return true;
    }

    case "microwave": {
      box(g, [1.56, 0.92, 0.92], [0, 0, 0], p.steel);
      box(g, [1.02, 0.72, 0.06], [-0.2, 0, 0.46], p.glassDark);
      box(g, [0.34, 0.72, 0.06], [0.54, 0, 0.46], p.iron);
      cyl(g, 0.03, 0.03, 0.56, [0.3, 0, 0.52], p.chrome);
      cyl(g, 0.08, 0.08, 0.06, [0.54, 0.18, 0.51], p.chrome, [Math.PI / 2, 0, 0]);
      return true;
    }

    case "television": {
      box(g, [2.2, 1.24, 0.06], [0, 0.18, 0], p.iron);
      box(g, [2.14, 1.18, 0.02], [0, 0.18, 0.03], p.glassDark);
      for (const s of [-1, 1]) {
        box(g, [0.05, 0.24, 0.05], [s * 0.68, -0.5, 0], p.steel);
        box(g, [0.06, 0.03, 0.48], [s * 0.68, -0.61, 0.04], p.steel);
      }
      return true;
    }

    case "speaker": {
      box(g, [0.78, 1.32, 0.72], [0, 0, 0], p.walnut);
      box(g, [0.68, 1.22, 0.04], [0, 0, 0.36], p.iron);
      cyl(g, 0.24, 0.18, 0.08, [0, -0.22, 0.37], p.copper, [Math.PI / 2, 0, 0], 32);
      sph(g, 0.09, [0, -0.22, 0.4], p.rubber);
      cyl(g, 0.12, 0.1, 0.06, [0, 0.32, 0.37], p.brass, [Math.PI / 2, 0, 0], 28);
      return true;
    }

    case "projector": {
      box(g, [1.46, 0.44, 1.06], [0, 0, 0], p.matteWhite);
      box(g, [1.4, 0.08, 1.0], [0, 0.23, 0], p.iron);
      cyl(g, 0.22, 0.24, 0.18, [0.34, 0, 0.56], p.iron, [Math.PI / 2, 0, 0]);
      sph(g, 0.16, [0.34, 0, 0.62], p.glassDark, [1, 1, 0.35]);
      return true;
    }

    case "wifi_router": {
      box(g, [1.24, 0.16, 0.72], [0, -0.28, 0.06], p.iron);
      box(g, [0.8, 0.03, 0.03], [0, -0.26, 0.43], p.greenLed);
      for (const x of [-0.54, -0.2, 0.2, 0.54]) {
        cyl(g, 0.024, 0.035, 0.88, [x, 0.16, -0.28], p.carbon, [-0.15, 0, 0]);
      }
      return true;
    }

    case "printer": {
      box(g, [1.56, 0.58, 1.06], [0, -0.06, 0], p.matteWhite);
      box(g, [1.48, 0.12, 0.98], [0, 0.24, -0.02], p.iron);
      box(g, [0.92, 0.38, 0.04], [0, 0.42, -0.32], p.steel, [-0.28, 0, 0]);
      box(g, [0.86, 0.04, 0.46], [0, -0.18, 0.62], p.matteWhite);
      return true;
    }

    case "tablet": {
      box(g, [1.42, 0.98, 0.05], [0, 0.08, 0], p.aluminum, [-0.36, 0, 0]);
      box(g, [1.34, 0.9, 0.02], [0, 0.08, 0.02], p.glassDark, [-0.36, 0, 0]);
      box(g, [0.58, 0.44, 0.04], [0, -0.18, -0.18], p.steel, [0.45, 0, 0]);
      cyl(g, 0.02, 0.02, 0.96, [0.84, 0.08, 0.1], p.matteWhite, [0, 0, -0.1]);
      return true;
    }

    case "bluetooth_speaker": {
      cyl(g, 0.42, 0.42, 1.56, [0, 0, 0], p.fabricSlate, [0, 0, Math.PI / 2], 32);
      for (const x of [-0.79, 0.79]) {
        cyl(g, 0.38, 0.38, 0.06, [x, 0, 0], p.iron, [0, 0, Math.PI / 2], 32);
        cyl(g, 0.22, 0.22, 0.08, [x, 0, 0], p.copper, [0, 0, Math.PI / 2], 24);
      }
      box(g, [0.42, 0.05, 0.12], [0, 0.42, 0], p.rubyRed);
      return true;
    }

    case "gaming_console": {
      box(g, [0.42, 1.48, 0.88], [0, 0, 0], p.iron);
      for (const x of [-0.23, 0.23]) {
        box(g, [0.05, 1.54, 0.94], [x, 0.02, 0], p.matteWhite);
      }
      box(g, [0.68, 0.06, 0.68], [0, -0.76, 0], p.rubber);
      box(g, [0.58, 0.22, 0.34], [0.54, -0.58, 0.36], p.matteWhite, [0.22, -0.35, 0]);
      return true;
    }

    case "ac_unit": {
      box(g, [2.05, 0.56, 0.5], [0, 0.06, 0], p.matteWhite);
      box(g, [1.85, 0.06, 0.08], [0, -0.18, 0.24], p.aluminum, [0.45, 0, 0]);
      box(g, [0.34, 0.1, 0.02], [0.66, 0.06, 0.26], p.cobalt);
      return true;
    }

    case "keyboard": {
      box(g, [1.82, 0.1, 0.76], [0, 0, 0], p.aluminum, [0.12, 0, 0]);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 11; c++) {
          box(
            g,
            [0.12, 0.05, 0.11],
            [-0.74 + c * 0.148, 0.07 - (r - 1.5) * 0.015, -0.22 + r * 0.14],
            (r + c) % 7 === 0 ? p.amber : p.iron,
            [0.12, 0, 0]
          );
        }
      }
      return true;
    }

    // ================= MECHANICAL (20) =================
    case "prototype": {
      tor(g, 0.7, 0.18, [0, 0, 0], p.iron);
      cyl(g, 0.42, 0.42, 0.5, [0, 0, 0], p.steel, [Math.PI / 2, 0, 0], 36);
      tor(g, 0.42, 0.055, [0, 0, 0.14], p.copper);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        box(g, [0.3, 0.04, 0.26], [Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0], p.steel, [0, 0, a + 0.35]);
      }
      return true;
    }

    case "gear_assembly": {
      for (const [cx, cy, r, mat] of [
        [-0.36, 0, 0.48, p.steel],
        [0.42, 0.18, 0.32, p.brass],
      ] as [number, number, number, THREE.Material][]) {
        cyl(g, r, r, 0.18, [cx, cy, 0], mat, [Math.PI / 2, 0, 0], 28);
        cyl(g, r * 0.28, r * 0.28, 0.28, [cx, cy, 0], p.iron, [Math.PI / 2, 0, 0]);
        const teeth = Math.round(r * 24);
        for (let i = 0; i < teeth; i++) {
          const a = (i * Math.PI * 2) / teeth;
          box(g, [0.09, 0.08, 0.16], [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0], mat, [0, 0, a]);
        }
      }
      return true;
    }

    case "ball_bearing": {
      tor(g, 0.72, 0.14, [0, 0, 0], p.steel);
      tor(g, 0.38, 0.12, [0, 0, 0], p.aluminum);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        sph(g, 0.11, [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], p.chrome);
      }
      return true;
    }

    case "engine_piston": {
      cyl(g, 0.44, 0.44, 0.48, [0, 0.42, 0], p.aluminum, undefined, 32);
      for (const y of [0.56, 0.48]) {
        tor(g, 0.445, 0.018, [0, y, 0], p.iron, [Math.PI / 2, 0, 0]);
      }
      box(g, [0.14, 0.76, 0.1], [0, -0.14, 0], p.steel);
      tor(g, 0.26, 0.07, [0, -0.58, 0], p.steel);
      return true;
    }

    case "pipe_valve": {
      cyl(g, 0.22, 0.22, 1.38, [0, -0.16, 0], p.brass, [0, 0, Math.PI / 2]);
      cyl(g, 0.34, 0.34, 0.09, [-0.66, -0.16, 0], p.brass, [0, 0, Math.PI / 2]);
      cyl(g, 0.34, 0.34, 0.09, [0.66, -0.16, 0], p.brass, [0, 0, Math.PI / 2]);
      cyl(g, 0.12, 0.16, 0.44, [0, 0.18, 0], p.brass);
      cyl(g, 0.04, 0.04, 0.26, [0, 0.48, 0], p.steel);
      tor(g, 0.42, 0.045, [0, 0.62, 0], p.rubyRed, [Math.PI / 2, 0, 0]);
      return true;
    }

    case "hydraulic_piston": {
      cyl(g, 0.24, 0.24, 1.05, [-0.36, 0, 0], p.cobalt, [0, 0, Math.PI / 2], 28);
      cyl(g, 0.1, 0.1, 0.88, [0.54, 0, 0], p.chrome, [0, 0, Math.PI / 2]);
      tor(g, 0.16, 0.055, [-0.96, 0, 0], p.steel);
      tor(g, 0.16, 0.055, [1.0, 0, 0], p.steel);
      return true;
    }

    case "bench_vise": {
      box(g, [1.26, 0.14, 0.68], [0, -0.44, 0], p.cobalt);
      box(g, [0.64, 0.56, 0.54], [-0.26, -0.1, 0], p.cobalt);
      box(g, [0.24, 0.56, 0.54], [0.36, -0.1, 0], p.cobalt);
      box(g, [0.1, 0.16, 0.54], [0.02, 0.2, 0], p.steel);
      box(g, [0.1, 0.16, 0.54], [0.26, 0.2, 0], p.steel);
      cyl(g, 0.04, 0.04, 0.68, [0.62, -0.08, 0], p.chrome);
      return true;
    }

    case "caliper": {
      box(g, [1.85, 0.14, 0.04], [0, 0.12, 0], p.steel);
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.88, 0.18);
          s.lineTo(-0.68, 0.18);
          s.lineTo(-0.76, -0.46);
          s.lineTo(-0.88, -0.18);
          s.closePath();
        },
        0.04,
        0.01,
        [0, 0, 0],
        p.steel
      );
      extrudeShape(
        g,
        (s) => {
          s.moveTo(-0.22, 0.18);
          s.lineTo(0.02, 0.18);
          s.lineTo(-0.18, -0.46);
          s.lineTo(-0.22, -0.18);
          s.closePath();
        },
        0.04,
        0.01,
        [0, 0, 0],
        p.steel
      );
      box(g, [0.46, 0.28, 0.08], [-0.08, 0.14, 0.03], p.iron);
      return true;
    }

    case "wrench": {
      box(g, [1.38, 0.16, 0.07], [0, 0, 0], p.chrome);
      tor(g, 0.22, 0.06, [-0.72, 0, 0], p.chrome, [0, 0, 0.45], Math.PI * 1.45);
      tor(g, 0.2, 0.055, [0.72, 0, 0], p.chrome);
      return true;
    }

    case "socket_ratchet": {
      cyl(g, 0.18, 0.18, 0.16, [-0.68, 0, 0], p.chrome);
      cyl(g, 0.1, 0.1, 0.18, [-0.68, -0.14, 0], p.steel);
      box(g, [1.1, 0.1, 0.08], [-0.08, 0, 0], p.chrome);
      cyl(g, 0.1, 0.11, 0.56, [0.58, 0, 0], p.rubber, [0, 0, Math.PI / 2]);
      return true;
    }

    case "axial_fan": {
      box(g, [1.46, 1.46, 0.36], [0, 0, 0], p.iron);
      tor(g, 0.58, 0.06, [0, 0, 0.18], p.steel);
      cyl(g, 0.2, 0.2, 0.24, [0, 0, 0], p.copper, [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        box(g, [0.46, 0.14, 0.03], [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0], p.aluminum, [0.4, 0, a]);
      }
      return true;
    }

    case "coil_spring": {
      box(g, [0.92, 0.09, 0.92], [0, -0.72, 0], p.iron);
      box(g, [0.92, 0.09, 0.92], [0, 0.72, 0], p.iron);
      for (let i = 0; i < 6; i++) {
        tor(g, 0.36, 0.065, [0, -0.52 + i * 0.21, 0], p.cobalt, [Math.PI / 2 + 0.14, 0, 0]);
      }
      return true;
    }

    case "turbocharger": {
      tor(g, 0.44, 0.22, [-0.22, 0.06, 0], p.aluminum);
      tor(g, 0.4, 0.2, [0.34, 0.06, 0], p.iron);
      cyl(g, 0.24, 0.24, 0.42, [0.06, 0.06, 0], p.steel, [0, 0, Math.PI / 2]);
      cyl(g, 0.14, 0.14, 0.56, [-0.22, 0.48, 0], p.aluminum);
      return true;
    }

    case "gearbox": {
      box(g, [0.92, 0.88, 0.88], [-0.24, 0, 0], p.cobalt);
      for (let i = -2; i <= 2; i++) {
        box(g, [0.96, 0.04, 0.92], [-0.24, i * 0.18, 0], p.iron);
      }
      cyl(g, 0.32, 0.38, 0.48, [0.44, 0, 0], p.steel, [0, 0, Math.PI / 2]);
      cyl(g, 0.1, 0.1, 0.44, [0.84, 0, 0], p.chrome, [0, 0, Math.PI / 2]);
      return true;
    }

    case "cnc_bracket": {
      box(g, [1.18, 0.16, 0.9], [0, -0.42, 0], p.aluminum);
      box(g, [0.16, 1.06, 0.9], [-0.51, 0.08, 0], p.aluminum);
      box(g, [0.76, 0.72, 0.08], [-0.14, -0.08, 0], p.steel, [0, 0, -0.25]);
      for (const z of [-0.28, 0.28]) {
        cyl(g, 0.06, 0.06, 0.1, [0.32, -0.32, z], p.brass, undefined, 6);
      }
      return true;
    }

    case "air_compressor": {
      cyl(g, 0.36, 0.36, 1.36, [0, -0.18, 0], p.rubyRed, [0, 0, Math.PI / 2], 32);
      sph(g, 0.36, [-0.68, -0.18, 0], p.rubyRed);
      sph(g, 0.36, [0.68, -0.18, 0], p.rubyRed);
      for (const x of [-0.46, 0.46]) {
        cyl(g, 0.06, 0.08, 0.22, [x, -0.56, 0], p.rubber);
      }
      box(g, [0.44, 0.34, 0.34], [-0.2, 0.34, 0], p.iron);
      cyl(g, 0.12, 0.12, 0.06, [0.38, 0.36, 0], p.brass, [Math.PI / 2, 0, 0]);
      return true;
    }

    case "robot_arm": {
      cyl(g, 0.44, 0.5, 0.24, [-0.3, -0.72, 0], p.iron, undefined, 32);
      box(g, [0.22, 0.84, 0.22], [-0.22, -0.22, 0], p.amber, [0, 0, -0.24]);
      cyl(g, 0.16, 0.16, 0.28, [-0.1, 0.2, 0], p.iron, [Math.PI / 2, 0, 0]);
      box(g, [0.76, 0.18, 0.18], [0.28, 0.36, 0], p.amber, [0, 0, 0.34]);
      box(g, [0.16, 0.1, 0.26], [0.66, 0.48, 0], p.steel);
      return true;
    }

    case "chain_sprocket": {
      for (const [cx, r] of [[-0.48, 0.42], [0.54, 0.26]] as [number, number][]) {
        cyl(g, r, r, 0.1, [cx, 0, 0], p.steel, [Math.PI / 2, 0, 0], 24);
        cyl(g, r * 0.3, r * 0.3, 0.18, [cx, 0, 0], p.iron, [Math.PI / 2, 0, 0]);
      }
      box(g, [1.02, 0.06, 0.12], [0.02, 0.36, 0], p.iron, [0, 0, -0.16]);
      box(g, [1.02, 0.06, 0.12], [0.02, -0.36, 0], p.iron, [0, 0, 0.16]);
      return true;
    }

    case "pulley_block": {
      tor(g, 0.16, 0.045, [0, 0.68, 0], p.iron, undefined, Math.PI * 1.45);
      box(g, [0.56, 0.96, 0.36], [0, -0.02, 0], p.steel);
      cyl(g, 0.34, 0.34, 0.16, [0, -0.04, 0], p.brass, [Math.PI / 2, 0, 0], 32);
      return true;
    }

    case "pressure_gauge": {
      cyl(g, 0.68, 0.68, 0.24, [0, 0.18, 0], p.brass, [Math.PI / 2, 0, 0], 36);
      cyl(g, 0.6, 0.6, 0.26, [0, 0.18, 0], p.matteWhite, [Math.PI / 2, 0, 0], 36);
      box(g, [0.05, 0.42, 0.04], [0.12, 0.26, 0.14], p.rubyRed, [0, 0, -0.58]);
      cyl(g, 0.11, 0.14, 0.48, [0, -0.66, 0], p.brass);
      return true;
    }

    default:
      return false;
  }
}
