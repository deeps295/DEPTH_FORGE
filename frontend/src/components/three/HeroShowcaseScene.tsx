import React, { Suspense, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Center, ContactShadows, Environment, Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ProceduralSampleMesh } from "./ModelViewer3D";
import type { SampleAsset } from "../../types";

const HERO_OBJECTS: { id: SampleAsset["presetShape"]; label: string }[] = [
  { id: "camera", label: "DSLR Camera" },
  { id: "sneaker", label: "Sneaker" },
  { id: "chair", label: "Chair" },
  { id: "drone", label: "Drone" },
];

const ParallaxRig: React.FC<{
  mouse: { x: number; y: number };
  shape: SampleAsset["presetShape"];
}> = ({ mouse, shape }) => {
  const rigRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (!rigRef.current) return;
    const targetRotY = mouse.x * 0.45;
    const targetRotX = -mouse.y * 0.28;
    rigRef.current.rotation.y = THREE.MathUtils.lerp(
      rigRef.current.rotation.y,
      targetRotY,
      Math.min(1, delta * 4)
    );
    rigRef.current.rotation.x = THREE.MathUtils.lerp(
      rigRef.current.rotation.x,
      targetRotX,
      Math.min(1, delta * 4)
    );
  });

  return (
    <group ref={rigRef} position={[0, 0.14, 0]} scale={[0.88, 0.88, 0.88]}>
      <Float speed={1.9} rotationIntensity={0.18} floatIntensity={0.32}>
        <Center>
          <ProceduralSampleMesh
            shape={shape}
            wireframe={false}
            materialPreset="studio"
            autoRotate
          />
        </Center>
      </Float>
    </group>
  );
};

export const HeroShowcaseScene: React.FC = () => {
  const [activeShape, setActiveShape] = useState<SampleAsset["presetShape"]>("camera");
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setMouse({ x: nx, y: ny });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setMouse({ x: 0, y: 0 })}
      className="relative w-full h-[380px] sm:h-[440px] rounded-[24px] overflow-hidden glass-card"
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.35, 0.5, 3.65], fov: 40 }}
      >
        <ambientLight intensity={0.95} />
        <directionalLight position={[4, 6, 5]} intensity={1.45} castShadow />
        <directionalLight position={[-4, 2, -3]} intensity={0.65} color="#E2E8F0" />
        <Suspense fallback={null}>
          <Environment preset="studio" />
          <ParallaxRig mouse={mouse} shape={activeShape} />
          <ContactShadows
            position={[0, -0.95, 0]}
            opacity={0.3}
            scale={5.2}
            blur={2.4}
            far={2.2}
            color="#0F172A"
          />
        </Suspense>
        <OrbitControls enableZoom={false} enablePan={false} enableDamping />
      </Canvas>

      {/* Switchable sample object pills */}
      <div className="absolute bottom-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 glass-panel px-2 py-1.5 rounded-full">
          {HERO_OBJECTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveShape(item.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                activeShape === item.id
                  ? "bg-coral text-pearl"
                  : "text-ink/75 dark:text-pearl/75 hover:text-ink dark:hover:text-pearl"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="glass-panel px-3 py-1 rounded-full text-[11px] font-medium text-ink/70 dark:text-pearl/70">
          Drag to orbit
        </span>
      </div>
    </div>
  );
};
