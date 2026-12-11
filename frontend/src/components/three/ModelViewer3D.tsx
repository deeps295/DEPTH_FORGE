import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Bounds,
  Center,
  ContactShadows,
  Environment,
  Float,
  Grid,
  Html,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { SampleAsset } from "../../types";
import { RealisticSampleDispatch } from "./RealisticSamples";

export type MaterialPreset = "studio" | "clay" | "metallic" | "coral";

class ViewerErrorBoundary extends Component<
  { children: React.ReactNode; onError: (msg: string) => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError: (msg: string) => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error.message || "Failed to load 3D model.");
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const ViewerLoadingIndicator: React.FC = () => (
  <Html center>
    <div className="glass-card rounded-2xl px-4 py-3 flex items-center gap-2.5 shadow-glass whitespace-nowrap">
      <span className="w-4 h-4 rounded-full border-2 border-coral border-t-transparent animate-spin" />
      <span className="text-xs font-semibold text-ink dark:text-pearl">
        Loading 3D GLB model...
      </span>
    </div>
  </Html>
);

interface ProceduralSampleMeshProps {
  shape: SampleAsset["presetShape"];
  wireframe: boolean;
  materialPreset: MaterialPreset;
  primaryColor?: string;
  accentColor?: string;
  autoRotate?: boolean;
}

export const ProceduralSampleMesh: React.FC<ProceduralSampleMeshProps> = ({
  shape,
  wireframe,
  materialPreset,
  autoRotate = false,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.42;
    }
  });

  return (
    <group ref={groupRef}>
      <RealisticSampleDispatch
        shape={shape}
        mode={materialPreset}
        wireframe={wireframe}
      />
    </group>
  );
};

interface LoadedGLBModelProps {
  url: string;
  wireframe: boolean;
  materialPreset: MaterialPreset;
  autoRotate: boolean;
}

const LoadedGLBModel: React.FC<LoadedGLBModelProps> = ({
  url,
  wireframe,
  materialPreset,
  autoRotate,
}) => {
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const origMat = mesh.material as THREE.MeshStandardMaterial;
        const hasVertexColors = Boolean(mesh.geometry?.attributes?.color);
        const hasTextureMap = Boolean(origMat?.map);

        if (materialPreset === "clay") {
          mesh.material = new THREE.MeshStandardMaterial({
            color: "#E2E8F0",
            roughness: 0.85,
            metalness: 0.05,
            wireframe,
            side: THREE.DoubleSide,
          });
        } else if (materialPreset === "metallic") {
          mesh.material = new THREE.MeshStandardMaterial({
            map: origMat?.map ?? null,
            color: hasTextureMap || hasVertexColors ? "#FFFFFF" : "#475569",
            vertexColors: hasVertexColors && !hasTextureMap,
            roughness: 0.24,
            metalness: 0.78,
            wireframe,
            side: THREE.DoubleSide,
          });
        } else if (materialPreset === "coral") {
          mesh.material = new THREE.MeshStandardMaterial({
            color: "#FF6B6B",
            roughness: 0.38,
            metalness: 0.15,
            wireframe,
            side: THREE.DoubleSide,
          });
        } else {
          // Preserve actual original loaded PBR material, color, and textures
          const mat = origMat ? origMat.clone() : new THREE.MeshStandardMaterial();
          mat.vertexColors = hasVertexColors && !hasTextureMap;
          mat.side = THREE.DoubleSide;
          mesh.material = mat;
        }
      }
    });
    return clone;
  }, [scene, materialPreset]);

  // Toggle wireframe directly on existing material without replacing original materials or textures
  useEffect(() => {
    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = (child as THREE.Mesh).material;
        if (Array.isArray(m)) {
          m.forEach((item) => {
            if ("wireframe" in item) (item as THREE.MeshStandardMaterial).wireframe = wireframe;
          });
        } else if (m && "wireframe" in m) {
          (m as THREE.MeshStandardMaterial).wireframe = wireframe;
        }
      }
    });
  }, [clonedScene, wireframe]);

  useEffect(() => {
    return () => {
      clonedScene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = (child as THREE.Mesh).material;
          if (Array.isArray(m)) m.forEach((item) => item.dispose());
          else m?.dispose();
        }
      });
    };
  }, [clonedScene]);

  useFrame((_state, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.4;
    }
  });

  return (
    <group ref={groupRef}>
      <Center>
        <primitive object={clonedScene} />
      </Center>
    </group>
  );
};

interface ModelViewer3DProps {
  glbUrl?: string | null;
  sampleShape?: SampleAsset["presetShape"];
  wireframe?: boolean;
  showGrid?: boolean;
  autoRotate?: boolean;
  materialPreset?: MaterialPreset;
  resetTrigger?: number;
  zoomStep?: { seq: number; factor: number };
  heightClass?: string;
}

export const ModelViewer: React.FC<ModelViewer3DProps> = ({
  glbUrl,
  sampleShape = "camera",
  wireframe = false,
  showGrid = true,
  autoRotate = true,
  materialPreset = "studio",
  resetTrigger = 0,
  zoomStep,
  heightClass = "h-[420px]",
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retrySeq, setRetrySeq] = useState(0);

  useEffect(() => {
    setLoadError(null);
  }, [glbUrl]);

  useEffect(() => {
    if (resetTrigger > 0 && controlsRef.current) {
      controlsRef.current.reset();
    }
  }, [resetTrigger]);

  useEffect(() => {
    if (!zoomStep || zoomStep.seq === 0 || !controlsRef.current) return;
    const ctrl = controlsRef.current;
    const cam = ctrl.object;
    const dir = cam.position.clone().sub(ctrl.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * zoomStep.factor, 1.5, 8);
    dir.setLength(nextLen);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  }, [zoomStep]);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-[22px] overflow-hidden border border-ink/10 dark:border-pearl/10 bg-gradient-to-b from-pearl-50 to-pearl-200 dark:from-ink-900 dark:to-ink-950`}
    >
      {loadError ? (
        <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-3">
          <p className="text-sm font-bold text-coral">Unable to load 3D model</p>
          <p className="text-xs text-ink/65 dark:text-pearl/65 max-w-xs">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoadError(null);
              setRetrySeq((n) => n + 1);
            }}
            className="px-4 py-1.5 rounded-full bg-ink text-pearl text-xs font-semibold hover:bg-coral transition-colors"
          >
            Retry Load
          </button>
        </div>
      ) : (
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.85, 3.6], fov: 42 }}
          gl={{ antialias: true, preserveDrawingBuffer: true }}
        >
          <ambientLight intensity={0.9} />
          <directionalLight position={[4, 6, 4]} intensity={1.45} castShadow />
          <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#E2E8F0" />
          <ViewerErrorBoundary key={`${glbUrl}-${retrySeq}`} onError={setLoadError}>
            <Suspense fallback={<ViewerLoadingIndicator />}>
              <Environment preset="studio" />
              <Float speed={1.4} rotationIntensity={0.08} floatIntensity={0.18}>
                {glbUrl ? (
                  <Bounds fit clip observe margin={1.25}>
                    <LoadedGLBModel
                      url={glbUrl}
                      wireframe={wireframe}
                      materialPreset={materialPreset}
                      autoRotate={autoRotate}
                    />
                  </Bounds>
                ) : (
                  <ProceduralSampleMesh
                    shape={sampleShape}
                    wireframe={wireframe}
                    materialPreset={materialPreset}
                    autoRotate={autoRotate}
                  />
                )}
              </Float>
              <ContactShadows
                position={[0, -1.12, 0]}
                opacity={0.32}
                scale={6}
                blur={2.4}
                far={2.4}
                color="#0F172A"
              />
              {showGrid && (
                <Grid
                  position={[0, -1.14, 0]}
                  args={[10, 10]}
                  cellSize={0.45}
                  cellThickness={0.55}
                  cellColor="#94A3B8"
                  sectionSize={1.8}
                  sectionThickness={1}
                  sectionColor="#64748B"
                  fadeDistance={9}
                  infiniteGrid
                />
              )}
            </Suspense>
          </ViewerErrorBoundary>
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            dampingFactor={0.06}
            minDistance={1.2}
            maxDistance={9}
          />
        </Canvas>
      )}
    </div>
  );
};

export const ModelViewer3D = ModelViewer;
