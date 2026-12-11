import React, { useMemo } from "react";
import * as THREE from "three";
import { getRealisticTextures } from "./sampleMaterials";
import type { SampleAsset } from "../../types";

export type SampleMaterialMode = "studio" | "clay" | "metallic" | "coral";

interface MaterialSpec {
  color: string;
  roughness: number;
  metalness: number;
  map?: THREE.Texture | null;
  bumpMap?: THREE.Texture | null;
  bumpScale?: number;
  clearcoat?: number;
  emissive?: string;
  emissiveIntensity?: number;
}

function makeMat(
  mode: SampleMaterialMode,
  wireframe: boolean,
  studioSpec: MaterialSpec,
  role: "main" | "secondary" | "accent" | "glass" = "main"
) {
  if (mode === "clay") {
    const shade =
      role === "secondary" ? "#F1F5F9" : role === "accent" ? "#CBD5E1" : "#E2E8F0";
    return {
      color: shade,
      roughness: 0.88,
      metalness: 0.04,
      wireframe,
    };
  }
  if (mode === "metallic") {
    const shade =
      role === "secondary" ? "#CBD5E1" : role === "accent" ? "#64748B" : "#94A3B8";
    return {
      color: shade,
      roughness: 0.22,
      metalness: 0.86,
      wireframe,
    };
  }
  if (mode === "coral") {
    const shade =
      role === "secondary" ? "#F8FAFC" : role === "accent" ? "#0F172A" : "#FF6B6B";
    return {
      color: shade,
      roughness: 0.38,
      metalness: 0.14,
      wireframe,
    };
  }
  return {
    color: studioSpec.color,
    roughness: studioSpec.roughness,
    metalness: studioSpec.metalness,
    map: studioSpec.map ?? null,
    bumpMap: studioSpec.bumpMap ?? null,
    bumpScale: studioSpec.bumpScale ?? 0.015,
    emissive: studioSpec.emissive ?? "#000000",
    emissiveIntensity: studioSpec.emissiveIntensity ?? 0,
    wireframe,
  };
}

interface SampleProps {
  mode: SampleMaterialMode;
  wireframe: boolean;
}

/** Realistic black leatherette & brushed alloy DSLR camera with optical glass lens. */
export const RealisticCameraModel: React.FC<SampleProps> = ({ mode, wireframe }) => {
  const tex = getRealisticTextures();

  const { bodyGeo, prismGeo, gripGeo } = useMemo(() => {
    const bodyShape = new THREE.Shape();
    const w = 0.86;
    const h = 0.5;
    const r = 0.08;
    bodyShape.moveTo(-w + r, -h);
    bodyShape.lineTo(w - r, -h);
    bodyShape.quadraticCurveTo(w, -h, w, -h + r);
    bodyShape.lineTo(w, h - r);
    bodyShape.quadraticCurveTo(w, h, w - r, h);
    bodyShape.lineTo(-w + r, h);
    bodyShape.quadraticCurveTo(-w, h, -w, h - r);
    bodyShape.lineTo(-w, -h + r);
    bodyShape.quadraticCurveTo(-w, -h, -w + r, -h);

    const bGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.52,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 5,
    });
    bGeo.translate(0, 0, -0.26);

    const pShape = new THREE.Shape();
    pShape.moveTo(-0.42, 0);
    pShape.lineTo(0.42, 0);
    pShape.lineTo(0.27, 0.25);
    pShape.lineTo(-0.27, 0.25);
    pShape.closePath();

    const pGeo = new THREE.ExtrudeGeometry(pShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 4,
    });
    pGeo.translate(0, 0, -0.22);

    const gShape = new THREE.Shape();
    gShape.moveTo(0, -0.44);
    gShape.lineTo(0.24, -0.44);
    gShape.quadraticCurveTo(0.35, -0.2, 0.34, 0.12);
    gShape.quadraticCurveTo(0.32, 0.42, 0.16, 0.46);
    gShape.lineTo(0, 0.46);
    gShape.closePath();

    const gGeo = new THREE.ExtrudeGeometry(gShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 5,
    });
    gGeo.rotateY(Math.PI / 2);

    return { bodyGeo: bGeo, prismGeo: pGeo, gripGeo: gGeo };
  }, []);

  const blackLeather = makeMat(
    mode,
    wireframe,
    {
      color: "#1B1D22",
      roughness: 0.78,
      metalness: 0.08,
      bumpMap: tex.leatherBump,
      bumpScale: 0.018,
    },
    "main"
  );
  const darkAlloy = makeMat(
    mode,
    wireframe,
    { color: "#272B33", roughness: 0.36, metalness: 0.62 },
    "secondary"
  );
  const rubberGrip = makeMat(
    mode,
    wireframe,
    {
      color: "#111317",
      roughness: 0.88,
      metalness: 0.04,
      bumpMap: tex.gripBump,
      bumpScale: 0.024,
    },
    "main"
  );
  const silverMetal = makeMat(
    mode,
    wireframe,
    { color: "#CBD2DB", roughness: 0.24, metalness: 0.88 },
    "secondary"
  );
  const redRing = makeMat(
    mode,
    wireframe,
    { color: "#B91C1C", roughness: 0.3, metalness: 0.35 },
    "accent"
  );

  return (
    <group position={[0, -0.05, -0.05]}>
      {/* Main DSLR chassis */}
      <mesh castShadow receiveShadow geometry={bodyGeo}>
        <meshStandardMaterial {...blackLeather} />
      </mesh>
      {/* Top magnesium alloy plate */}
      <mesh castShadow position={[0, 0.54, 0]}>
        <boxGeometry args={[1.68, 0.08, 0.54]} />
        <meshStandardMaterial {...darkAlloy} />
      </mesh>
      {/* Bottom base plate */}
      <mesh castShadow position={[0, -0.53, 0]}>
        <boxGeometry args={[1.66, 0.06, 0.54]} />
        <meshStandardMaterial {...darkAlloy} />
      </mesh>
      {/* Pentaprism housing */}
      <mesh castShadow geometry={prismGeo} position={[0.04, 0.56, 0]}>
        <meshStandardMaterial {...darkAlloy} />
      </mesh>
      {/* Hot shoe rails */}
      <mesh castShadow position={[0.04, 0.83, -0.02]}>
        <boxGeometry args={[0.26, 0.03, 0.24]} />
        <meshStandardMaterial {...silverMetal} />
      </mesh>
      {/* Ergonomic hand grip */}
      <mesh castShadow geometry={gripGeo} position={[-0.78, -0.02, 0.2]}>
        <meshStandardMaterial {...blackLeather} />
      </mesh>
      {/* Mode & shutter control dials */}
      <mesh castShadow position={[0.56, 0.62, 0.02]}>
        <cylinderGeometry args={[0.13, 0.13, 0.09, 28]} />
        <meshStandardMaterial {...darkAlloy} />
      </mesh>
      <mesh castShadow position={[-0.64, 0.61, 0.08]}>
        <cylinderGeometry args={[0.1, 0.1, 0.07, 24]} />
        <meshStandardMaterial {...silverMetal} />
      </mesh>
      <mesh castShadow position={[-0.68, 0.54, 0.28]} rotation={[0.45, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.06, 20]} />
        <meshStandardMaterial {...silverMetal} />
      </mesh>
      {/* Lens bayonet mount ring */}
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0.06, -0.02, 0.31]}>
        <cylinderGeometry args={[0.49, 0.51, 0.07, 40]} />
        <meshStandardMaterial {...silverMetal} />
      </mesh>
      {/* Primary lens barrel */}
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0.06, -0.02, 0.55]}>
        <cylinderGeometry args={[0.45, 0.47, 0.45, 40]} />
        <meshStandardMaterial {...darkAlloy} />
      </mesh>
      {/* Knurled rubber zoom & focus rings */}
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0.06, -0.02, 0.48]}>
        <cylinderGeometry args={[0.468, 0.468, 0.16, 40]} />
        <meshStandardMaterial {...rubberGrip} />
      </mesh>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0.06, -0.02, 0.72]}>
        <cylinderGeometry args={[0.452, 0.452, 0.12, 40]} />
        <meshStandardMaterial {...rubberGrip} />
      </mesh>
      {/* Optical ring trim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0.06, -0.02, 0.81]}>
        <torusGeometry args={[0.445, 0.016, 12, 40]} />
        <meshStandardMaterial {...redRing} />
      </mesh>
      {/* Inner recessed matte barrel bezel */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0.06, -0.02, 0.8]}>
        <cylinderGeometry args={[0.38, 0.41, 0.08, 36]} />
        <meshStandardMaterial {...makeMat(mode, wireframe, { color: "#0D0F14", roughness: 0.7, metalness: 0.2 }, "main")} />
      </mesh>
      {/* Multi-coated convex optical glass element */}
      <mesh position={[0.06, -0.02, 0.79]} scale={[1, 1, 0.22]}>
        <sphereGeometry args={[0.36, 36, 24]} />
        {mode === "studio" ? (
          <meshPhysicalMaterial
            color="#0B2239"
            roughness={0.04}
            metalness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.04}
            reflectivity={1}
            wireframe={wireframe}
          />
        ) : (
          <meshStandardMaterial {...darkAlloy} />
        )}
      </mesh>
      {/* Rear LCD screen & optical viewfinder eyecup */}
      <mesh position={[0.04, -0.06, -0.31]}>
        <boxGeometry args={[0.92, 0.62, 0.03]} />
        <meshStandardMaterial
          {...makeMat(mode, wireframe, { color: "#090C12", roughness: 0.1, metalness: 0.45 }, "main")}
        />
      </mesh>
      <mesh position={[0.04, 0.62, -0.31]}>
        <boxGeometry args={[0.34, 0.22, 0.1]} />
        <meshStandardMaterial {...rubberGrip} />
      </mesh>
    </group>
  );
};

/** Sculpted crisp-white ergonomic sneaker with midsole, outsole tread, ankle opening, tongue, and laces. */
export const RealisticSneakerModel: React.FC<SampleProps> = ({ mode, wireframe }) => {
  const tex = getRealisticTextures();

  const {
    outsoleGeo,
    midsoleGeo,
    upperGeo,
    toeCapGeo,
    quarterGeo,
    tongueGeo,
    heelCupGeo,
  } = useMemo(() => {
    // 1. Sculpted rubber outsole with subtle midfoot arch and toe spring
    const oShape = new THREE.Shape();
    oShape.moveTo(-0.96, -0.43);
    oShape.lineTo(-0.36, -0.44);
    oShape.quadraticCurveTo(-0.04, -0.4, 0.24, -0.44);
    oShape.lineTo(0.68, -0.43);
    oShape.quadraticCurveTo(0.95, -0.4, 1.07, -0.29);
    oShape.lineTo(1.04, -0.24);
    oShape.lineTo(0.66, -0.34);
    oShape.lineTo(0.22, -0.34);
    oShape.lineTo(-0.42, -0.34);
    oShape.lineTo(-0.98, -0.32);
    oShape.closePath();

    const oGeo = new THREE.ExtrudeGeometry(oShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.03,
      bevelSegments: 4,
    });
    oGeo.translate(0, 0, -0.24);

    // 2. Sculpted EVA cushioned midsole (thicker heel wedge tapering to forefoot)
    const mShape = new THREE.Shape();
    mShape.moveTo(-0.97, -0.34);
    mShape.lineTo(0.66, -0.35);
    mShape.quadraticCurveTo(0.96, -0.32, 1.06, -0.24);
    mShape.quadraticCurveTo(1.06, -0.17, 0.96, -0.15);
    mShape.lineTo(0.56, -0.17);
    mShape.lineTo(-0.08, -0.13);
    mShape.lineTo(-0.56, -0.1);
    mShape.lineTo(-0.93, -0.07);
    mShape.quadraticCurveTo(-1.05, -0.19, -0.97, -0.34);

    const mGeo = new THREE.ExtrudeGeometry(mShape, {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.04,
      bevelSegments: 6,
    });
    mGeo.translate(0, 0, -0.225);

    // 3. Organic contoured sneaker upper body (generous curved bevels -> no boxy edges)
    const uShape = new THREE.Shape();
    uShape.moveTo(-0.9, -0.1);
    uShape.lineTo(0.94, -0.18);
    uShape.quadraticCurveTo(1.05, -0.08, 0.9, 0.01);
    uShape.quadraticCurveTo(0.7, 0.09, 0.44, 0.13);
    uShape.lineTo(-0.04, 0.36);
    uShape.quadraticCurveTo(-0.16, 0.42, -0.25, 0.36);
    uShape.quadraticCurveTo(-0.45, 0.25, -0.66, 0.27);
    uShape.quadraticCurveTo(-0.82, 0.29, -0.9, 0.42);
    uShape.bezierCurveTo(-1.01, 0.27, -1.01, 0.04, -0.9, -0.1);

    const uGeo = new THREE.ExtrudeGeometry(uShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.075,
      bevelSegments: 8,
    });
    uGeo.translate(0, 0, -0.15);

    // 4. Rounded leather toe-cap mudguard wrapping forefoot
    const tShape = new THREE.Shape();
    tShape.moveTo(0.52, -0.19);
    tShape.lineTo(0.97, -0.19);
    tShape.quadraticCurveTo(1.07, -0.08, 0.9, 0.02);
    tShape.quadraticCurveTo(0.72, 0.08, 0.56, 0.07);
    tShape.quadraticCurveTo(0.46, -0.05, 0.52, -0.19);

    const tGeo = new THREE.ExtrudeGeometry(tShape, {
      depth: 0.33,
      bevelEnabled: true,
      bevelThickness: 0.155,
      bevelSize: 0.06,
      bevelSegments: 7,
    });
    tGeo.translate(0, 0, -0.165);

    // 5. Sleek swept quarter panel wing overlay (placed on left & right sides)
    const qShape = new THREE.Shape();
    qShape.moveTo(-0.56, 0.08);
    qShape.quadraticCurveTo(-0.16, 0.0, 0.34, 0.07);
    qShape.quadraticCurveTo(-0.05, 0.18, -0.52, 0.2);
    qShape.closePath();

    const qGeo = new THREE.ExtrudeGeometry(qShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });

    // 6. Plush angled sneaker tongue rising from throat
    const tgShape = new THREE.Shape();
    tgShape.moveTo(-0.14, 0);
    tgShape.lineTo(0.14, 0);
    tgShape.lineTo(0.12, 0.38);
    tgShape.quadraticCurveTo(0, 0.44, -0.12, 0.38);
    tgShape.closePath();

    const tgGeo = new THREE.ExtrudeGeometry(tgShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.025,
      bevelSegments: 4,
    });
    tgGeo.rotateY(Math.PI / 2);
    tgGeo.translate(-0.025, 0, 0);

    // 7. Stabilizer heel cup wrapping back of sneaker
    const hcShape = new THREE.Shape();
    hcShape.moveTo(-0.98, -0.11);
    hcShape.lineTo(-0.56, -0.11);
    hcShape.quadraticCurveTo(-0.62, 0.08, -0.78, 0.16);
    hcShape.lineTo(-0.96, 0.16);
    hcShape.bezierCurveTo(-1.04, 0.06, -1.03, -0.04, -0.98, -0.11);

    const hcGeo = new THREE.ExtrudeGeometry(hcShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.15,
      bevelSize: 0.05,
      bevelSegments: 6,
    });
    hcGeo.translate(0, 0, -0.17);

    return {
      outsoleGeo: oGeo,
      midsoleGeo: mGeo,
      upperGeo: uGeo,
      toeCapGeo: tGeo,
      quarterGeo: qGeo,
      tongueGeo: tgGeo,
      heelCupGeo: hcGeo,
    };
  }, []);

  const whiteKnit = makeMat(
    mode,
    wireframe,
    {
      color: "#F8FAFC",
      roughness: 0.72,
      metalness: 0.03,
      map: tex.knitColor,
      bumpMap: tex.knitBump,
      bumpScale: 0.014,
    },
    "main"
  );
  const whiteLeather = makeMat(
    mode,
    wireframe,
    {
      color: "#FFFFFF",
      roughness: 0.42,
      metalness: 0.04,
      bumpMap: tex.leatherBump,
      bumpScale: 0.008,
    },
    "secondary"
  );
  const crispMidsole = makeMat(
    mode,
    wireframe,
    { color: "#F6F7F9", roughness: 0.48, metalness: 0.02 },
    "secondary"
  );
  const rubberSole = makeMat(
    mode,
    wireframe,
    { color: "#D6CEC0", roughness: 0.84, metalness: 0.02 },
    "accent"
  );
  const quarterSilver = makeMat(
    mode,
    wireframe,
    { color: "#E2E8F0", roughness: 0.38, metalness: 0.12 },
    "accent"
  );
  const sockLiner = makeMat(
    mode,
    wireframe,
    { color: "#475569", roughness: 0.85, metalness: 0.02 },
    "main"
  );
  const chromeMetal = makeMat(
    mode,
    wireframe,
    { color: "#CBD5E1", roughness: 0.2, metalness: 0.88 },
    "accent"
  );

  return (
    <group rotation={[0, -0.35, 0]} position={[0, 0.06, 0]}>
      {/* Outsole & waffle tread lugs */}
      <mesh castShadow receiveShadow geometry={outsoleGeo}>
        <meshStandardMaterial {...rubberSole} />
      </mesh>
      {[-0.74, -0.5, 0.32, 0.56, 0.78].map((lx, idx) => (
        <mesh key={idx} position={[lx, -0.47, 0]}>
          <boxGeometry args={[0.12, 0.03, 0.5]} />
          <meshStandardMaterial {...rubberSole} />
        </mesh>
      ))}

      {/* Cushioned EVA Midsole */}
      <mesh castShadow receiveShadow geometry={midsoleGeo}>
        <meshStandardMaterial {...crispMidsole} />
      </mesh>

      {/* Main contoured white knit upper */}
      <mesh castShadow receiveShadow geometry={upperGeo}>
        <meshStandardMaterial {...whiteKnit} />
      </mesh>

      {/* Smooth tumbled white leather toe cap overlay */}
      <mesh castShadow geometry={toeCapGeo}>
        <meshStandardMaterial {...whiteLeather} />
      </mesh>

      {/* Sculpted heel stabilizer cup & heel pull loop */}
      <mesh castShadow geometry={heelCupGeo}>
        <meshStandardMaterial {...whiteLeather} />
      </mesh>
      <mesh castShadow position={[-0.95, 0.44, 0]} rotation={[0, 0, -0.35]}>
        <torusGeometry args={[0.06, 0.018, 10, 20]} />
        <meshStandardMaterial {...quarterSilver} />
      </mesh>

      {/* Open padded ankle collar cushion + recessed interior lining well */}
      <mesh position={[-0.56, 0.365, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.38, 1, 1]}>
        <torusGeometry args={[0.2, 0.068, 14, 32]} />
        <meshStandardMaterial {...whiteLeather} />
      </mesh>
      <mesh position={[-0.56, 0.355, 0]} scale={[1.35, 0.45, 0.92]}>
        <cylinderGeometry args={[0.175, 0.16, 0.1, 24]} />
        <meshStandardMaterial {...sockLiner} />
      </mesh>

      {/* Angled padded white tongue + woven top badge */}
      <mesh castShadow geometry={tongueGeo} position={[-0.14, 0.24, 0]} rotation={[0, 0, 0.52]}>
        <meshStandardMaterial {...whiteKnit} />
      </mesh>
      <mesh position={[-0.29, 0.51, 0]} rotation={[0, 0, 0.52]}>
        <boxGeometry args={[0.072, 0.08, 0.16]} />
        <meshStandardMaterial {...quarterSilver} />
      </mesh>

      {/* Swept side quarter panel overlays (lateral & medial) */}
      <mesh castShadow geometry={quarterGeo} position={[0, 0, 0.285]}>
        <meshStandardMaterial {...quarterSilver} />
      </mesh>
      <mesh castShadow geometry={quarterGeo} position={[0, 0, -0.315]}>
        <meshStandardMaterial {...quarterSilver} />
      </mesh>

      {/* Parallel eyestay leather strips + eyelets + crisscross laces */}
      {[-0.145, 0.145].map((ez, sideIdx) => (
        <mesh
          key={sideIdx}
          castShadow
          position={[0.18, 0.325, ez]}
          rotation={[0, 0, -0.45]}
        >
          <boxGeometry args={[0.58, 0.06, 0.065]} />
          <meshStandardMaterial {...whiteLeather} />
        </mesh>
      ))}
      {[
        { x: 0.35, y: 0.245 },
        { x: 0.23, y: 0.305 },
        { x: 0.11, y: 0.36 },
        { x: -0.01, y: 0.415 },
      ].map((pt, idx) => (
        <group key={idx}>
          {/* Silver eyelets */}
          <mesh position={[pt.x, pt.y + 0.02, 0.155]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.03, 14]} />
            <meshStandardMaterial {...chromeMetal} />
          </mesh>
          <mesh position={[pt.x, pt.y + 0.02, -0.155]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.03, 14]} />
            <meshStandardMaterial {...chromeMetal} />
          </mesh>
          {/* Crisscross laces spanning instep */}
          <mesh position={[pt.x, pt.y + 0.035, 0]} rotation={[Math.PI / 2, 0.2, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.33, 10]} />
            <meshStandardMaterial {...whiteLeather} />
          </mesh>
          <mesh position={[pt.x, pt.y + 0.035, 0]} rotation={[Math.PI / 2, -0.2, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.33, 10]} />
            <meshStandardMaterial {...whiteLeather} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Natural warm walnut/oak wood chair with sculpted backrest spindles & oatmeal woven cushion. */
export const RealisticChairModel: React.FC<SampleProps> = ({ mode, wireframe }) => {
  const tex = getRealisticTextures();

  const { seatFrameGeo, backrestTopGeo, cushionGeo } = useMemo(() => {
    const sf = new THREE.Shape();
    const w = 0.62;
    const d = 0.58;
    const r = 0.1;
    sf.moveTo(-w + r, -d);
    sf.lineTo(w - r, -d);
    sf.quadraticCurveTo(w, -d, w, -d + r);
    sf.lineTo(w, d - r);
    sf.quadraticCurveTo(w, d, w - r, d);
    sf.lineTo(-w + r, d);
    sf.quadraticCurveTo(-w, d, -w, d - r);
    sf.lineTo(-w, -d + r);
    sf.quadraticCurveTo(-w, -d, -w + r, -d);

    const sGeo = new THREE.ExtrudeGeometry(sf, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 4,
    });
    sGeo.rotateX(Math.PI / 2);

    // Curved crest rail on backrest top
    const bShape = new THREE.Shape();
    bShape.moveTo(-0.62, 0);
    bShape.quadraticCurveTo(0, 0.14, 0.62, 0);
    bShape.lineTo(0.62, 0.18);
    bShape.quadraticCurveTo(0, 0.3, -0.62, 0.18);
    bShape.closePath();
    const bGeo = new THREE.ExtrudeGeometry(bShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 4,
    });
    bGeo.translate(0, 0, -0.035);

    const cShape = new THREE.Shape();
    const cw = 0.54;
    const cd = 0.5;
    const cr = 0.09;
    cShape.moveTo(-cw + cr, -cd);
    cShape.lineTo(cw - cr, -cd);
    cShape.quadraticCurveTo(cw, -cd, cw, -cd + cr);
    cShape.lineTo(cw, cd - cr);
    cShape.quadraticCurveTo(cw, cd, cw - cr, cd);
    cShape.lineTo(-cw + cr, cd);
    cShape.quadraticCurveTo(-cw, cd, -cw, cd - cr);
    cShape.lineTo(-cw, -cd + cr);
    cShape.quadraticCurveTo(-cw, -cd, -cw + cr, -cd);
    const cGeo = new THREE.ExtrudeGeometry(cShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 5,
    });
    cGeo.rotateX(Math.PI / 2);

    return { seatFrameGeo: sGeo, backrestTopGeo: bGeo, cushionGeo: cGeo };
  }, []);

  const walnutWood = makeMat(
    mode,
    wireframe,
    {
      color: "#A96E3B",
      roughness: 0.46,
      metalness: 0.04,
      map: tex.woodColor,
      bumpMap: tex.woodBump,
      bumpScale: 0.02,
    },
    "main"
  );
  const linenCushion = makeMat(
    mode,
    wireframe,
    {
      color: "#ECE5D7",
      roughness: 0.88,
      metalness: 0.01,
      map: tex.fabricColor,
    },
    "secondary"
  );

  return (
    <group position={[0, -0.14, 0]}>
      {/* Contoured solid wood seat base */}
      <mesh castShadow receiveShadow geometry={seatFrameGeo} position={[0, 0.04, 0]}>
        <meshStandardMaterial {...walnutWood} />
      </mesh>
      {/* Woven oatmeal cushion */}
      <mesh castShadow receiveShadow geometry={cushionGeo} position={[0, 0.11, 0.03]}>
        <meshStandardMaterial {...linenCushion} />
      </mesh>

      {/* Backrest posts & curved wooden crest rail + 4 sculpted spindles */}
      <group position={[0, 0.02, -0.52]} rotation={[-0.12, 0, 0]}>
        {[-0.54, 0.54].map((x, idx) => (
          <mesh key={idx} castShadow position={[x, 0.56, 0]}>
            <cylinderGeometry args={[0.042, 0.048, 1.1, 16]} />
            <meshStandardMaterial {...walnutWood} />
          </mesh>
        ))}
        <mesh castShadow geometry={backrestTopGeo} position={[0, 0.92, 0]}>
          <meshStandardMaterial {...walnutWood} />
        </mesh>
        {[-0.3, -0.1, 0.1, 0.3].map((x, idx) => (
          <mesh key={idx} castShadow position={[x, 0.48, 0]}>
            <cylinderGeometry args={[0.022, 0.024, 0.92, 12]} />
            <meshStandardMaterial {...walnutWood} />
          </mesh>
        ))}
      </group>

      {/* Splayed wooden legs + wooden side stretchers */}
      {[
        { pos: [-0.5, -0.44, 0.48] as [number, number, number], rot: [0.07, 0, -0.06] as [number, number, number] },
        { pos: [0.5, -0.44, 0.48] as [number, number, number], rot: [0.07, 0, 0.06] as [number, number, number] },
        { pos: [-0.5, -0.44, -0.48] as [number, number, number], rot: [-0.07, 0, -0.06] as [number, number, number] },
        { pos: [0.5, -0.44, -0.48] as [number, number, number], rot: [-0.07, 0, 0.06] as [number, number, number] },
      ].map((leg, idx) => (
        <mesh key={idx} castShadow position={leg.pos} rotation={leg.rot}>
          <cylinderGeometry args={[0.045, 0.028, 0.9, 16]} />
          <meshStandardMaterial {...walnutWood} />
        </mesh>
      ))}
      {[-0.48, 0.48].map((x, idx) => (
        <mesh key={idx} castShadow position={[x, -0.46, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.92, 12]} />
          <meshStandardMaterial {...walnutWood} />
        </mesh>
      ))}
    </group>
  );
};

/** Realistic matte carbon-fiber & titanium quadcopter drone with gimbal & propellers. */
export const RealisticDroneModel: React.FC<SampleProps> = ({ mode, wireframe }) => {
  const tex = getRealisticTextures();

  const carbonMat = makeMat(
    mode,
    wireframe,
    {
      color: "#252A33",
      roughness: 0.42,
      metalness: 0.28,
      map: tex.carbonColor,
      bumpMap: tex.carbonBump,
      bumpScale: 0.015,
    },
    "main"
  );
  const titaniumMat = makeMat(
    mode,
    wireframe,
    { color: "#64748B", roughness: 0.34, metalness: 0.65 },
    "secondary"
  );
  const aluminumMat = makeMat(
    mode,
    wireframe,
    { color: "#CBD5E1", roughness: 0.24, metalness: 0.88 },
    "secondary"
  );
  const ledFront = makeMat(
    mode,
    wireframe,
    { color: "#22C55E", roughness: 0.2, metalness: 0.1, emissive: "#16A34A", emissiveIntensity: 0.5 },
    "accent"
  );
  const ledRear = makeMat(
    mode,
    wireframe,
    { color: "#EF4444", roughness: 0.2, metalness: 0.1, emissive: "#DC2626", emissiveIntensity: 0.5 },
    "accent"
  );

  return (
    <group position={[0, 0.04, 0]}>
      {/* Central stealth fuselage & battery pack */}
      <mesh castShadow>
        <boxGeometry args={[0.76, 0.22, 1.08]} />
        <meshStandardMaterial {...carbonMat} />
      </mesh>
      <mesh castShadow position={[0, 0.15, -0.04]}>
        <boxGeometry args={[0.56, 0.1, 0.82]} />
        <meshStandardMaterial {...titaniumMat} />
      </mesh>
      {/* Front optical sensor eyes */}
      {[-0.14, 0.14].map((x, idx) => (
        <mesh key={idx} position={[x, 0.02, 0.54]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.04, 16]} />
          <meshStandardMaterial
            {...makeMat(mode, wireframe, { color: "#0B1E36", roughness: 0.1, metalness: 0.5 }, "accent")}
          />
        </mesh>
      ))}
      {/* 3-axis camera gimbal */}
      <mesh castShadow position={[0, -0.18, 0.36]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial {...carbonMat} />
      </mesh>
      <mesh position={[0, -0.18, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.06, 20]} />
        <meshStandardMaterial
          {...makeMat(mode, wireframe, { color: "#09182D", roughness: 0.06, metalness: 0.4 }, "accent")}
        />
      </mesh>
      {/* 4 Rotor arms + brushless motor bells + carbon props + nav LEDs */}
      {[
        { pos: [0.82, 0.06, 0.82], front: true, rot: -Math.PI / 4 },
        { pos: [-0.82, 0.06, 0.82], front: true, rot: Math.PI / 4 },
        { pos: [0.82, 0.06, -0.82], front: false, rot: Math.PI / 4 },
        { pos: [-0.82, 0.06, -0.82], front: false, rot: -Math.PI / 4 },
      ].map((arm, idx) => (
        <group key={idx}>
          <mesh
            castShadow
            position={[arm.pos[0] * 0.5, 0.02, arm.pos[2] * 0.5]}
            rotation={[0, arm.rot, 0]}
          >
            <boxGeometry args={[1.15, 0.065, 0.1]} />
            <meshStandardMaterial {...titaniumMat} />
          </mesh>
          {/* Motor bell */}
          <mesh castShadow position={[arm.pos[0], 0.08, arm.pos[2]]}>
            <cylinderGeometry args={[0.11, 0.12, 0.12, 24]} />
            <meshStandardMaterial {...aluminumMat} />
          </mesh>
          {/* Twin-blade propeller */}
          <mesh
            castShadow
            position={[arm.pos[0], 0.16, arm.pos[2]]}
            rotation={[0, idx * 0.85, 0]}
          >
            <boxGeometry args={[0.88, 0.014, 0.065]} />
            <meshStandardMaterial {...carbonMat} />
          </mesh>
          {/* Safety shroud arc */}
          <mesh castShadow position={[arm.pos[0], 0.12, arm.pos[2]]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.45, 0.018, 10, 32]} />
            <meshStandardMaterial {...titaniumMat} />
          </mesh>
          {/* Orientation LED */}
          <mesh position={[arm.pos[0], -0.01, arm.pos[2]]}>
            <sphereGeometry args={[0.032, 12, 12]} />
            <meshStandardMaterial {...(arm.front ? ledFront : ledRear)} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Dispatch realistic procedural hardware & product models across Gallery & Hero. */
export const RealisticSampleDispatch: React.FC<{
  shape: SampleAsset["presetShape"];
  mode: SampleMaterialMode;
  wireframe: boolean;
}> = ({ shape, mode, wireframe }) => {
  const tex = getRealisticTextures();

  if (shape === "camera") {
    return <RealisticCameraModel mode={mode} wireframe={wireframe} />;
  }
  if (shape === "sneaker") {
    return <RealisticSneakerModel mode={mode} wireframe={wireframe} />;
  }
  if (shape === "chair") {
    return <RealisticChairModel mode={mode} wireframe={wireframe} />;
  }
  if (shape === "drone") {
    return <RealisticDroneModel mode={mode} wireframe={wireframe} />;
  }

  if (shape === "lamp") {
    const charcoal = makeMat(mode, wireframe, { color: "#272B33", roughness: 0.48, metalness: 0.25 }, "main");
    const brass = makeMat(mode, wireframe, { color: "#C69C4E", roughness: 0.26, metalness: 0.85 }, "accent");
    const walnut = makeMat(
      mode,
      wireframe,
      { color: "#9C6638", roughness: 0.48, metalness: 0.04, map: tex.woodColor, bumpMap: tex.woodBump },
      "secondary"
    );
    const warmBulb = makeMat(
      mode,
      wireframe,
      { color: "#FEF3C7", roughness: 0.2, metalness: 0, emissive: "#FDE68A", emissiveIntensity: 0.65 },
      "accent"
    );
    return (
      <group position={[0, -0.1, 0]}>
        <mesh castShadow position={[0, -0.82, 0]}>
          <cylinderGeometry args={[0.52, 0.58, 0.1, 36]} />
          <meshStandardMaterial {...walnut} />
        </mesh>
        <mesh castShadow position={[-0.22, -0.1, 0]} rotation={[0, 0, -0.2]}>
          <cylinderGeometry args={[0.04, 0.042, 1.44, 18]} />
          <meshStandardMaterial {...brass} />
        </mesh>
        <mesh castShadow position={[0.18, 0.52, 0]} rotation={[0, 0, 0.38]}>
          <coneGeometry args={[0.5, 0.54, 36]} />
          <meshStandardMaterial {...charcoal} />
        </mesh>
        <mesh position={[0.24, 0.34, 0]}>
          <sphereGeometry args={[0.14, 20, 20]} />
          <meshStandardMaterial {...warmBulb} />
        </mesh>
      </group>
    );
  }

  if (shape === "sculpture") {
    const bronze = makeMat(
      mode,
      wireframe,
      { color: "#8C6943", roughness: 0.34, metalness: 0.72 },
      "main"
    );
    const stone = makeMat(
      mode,
      wireframe,
      { color: "#DFD7C8", roughness: 0.78, metalness: 0.04, map: tex.travertineColor },
      "secondary"
    );
    return (
      <group>
        <mesh castShadow position={[0, 0.08, 0]}>
          <torusKnotGeometry args={[0.6, 0.19, 160, 28]} />
          <meshStandardMaterial {...bronze} />
        </mesh>
        <mesh castShadow position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.54, 0.6, 0.16, 36]} />
          <meshStandardMaterial {...stone} />
        </mesh>
      </group>
    );
  }

  // "prototype" / precision mechanical rotor
  const steel = makeMat(
    mode,
    wireframe,
    { color: "#9BA4B0", roughness: 0.24, metalness: 0.88 },
    "main"
  );
  const anodizedSlate = makeMat(
    mode,
    wireframe,
    { color: "#3B4252", roughness: 0.4, metalness: 0.58 },
    "secondary"
  );
  const copperBearing = makeMat(
    mode,
    wireframe,
    { color: "#B87333", roughness: 0.28, metalness: 0.86 },
    "accent"
  );

  return (
    <group>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.72, 0.2, 24, 48]} />
        <meshStandardMaterial {...anodizedSlate} />
      </mesh>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.52, 36]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.06, 16, 36]} />
        <meshStandardMaterial {...copperBearing} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i * Math.PI) / 3;
        return (
          <mesh
            key={i}
            castShadow
            position={[Math.cos(angle) * 0.55, Math.sin(angle) * 0.55, 0]}
            rotation={[0, 0, angle + 0.35]}
          >
            <boxGeometry args={[0.32, 0.04, 0.28]} />
            <meshStandardMaterial {...steel} />
          </mesh>
        );
      })}
    </group>
  );
};
