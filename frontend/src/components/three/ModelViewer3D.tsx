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
  primaryColor = "#0F172A",
  accentColor = "#FF6B6B",
  autoRotate = false,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.42;
    }
  });

  const mainMatProps = useMemo(() => {
    if (materialPreset === "clay") {
      return { color: "#E2E8F0", roughness: 0.88, metalness: 0.04, wireframe };
    }
    if (materialPreset === "metallic") {
      return { color: "#334155", roughness: 0.22, metalness: 0.85, wireframe };
    }
    if (materialPreset === "coral") {
      return { color: "#FF6B6B", roughness: 0.35, metalness: 0.15, wireframe };
    }
    return { color: primaryColor, roughness: 0.36, metalness: 0.25, wireframe };
  }, [materialPreset, primaryColor, wireframe]);

  const accentMatProps = useMemo(() => {
    if (materialPreset === "clay") {
      return { color: "#CBD5E1", roughness: 0.9, metalness: 0.02, wireframe };
    }
    return { color: accentColor, roughness: 0.28, metalness: 0.35, wireframe };
  }, [materialPreset, accentColor, wireframe]);

  const neutralMatProps = useMemo(
    () => ({
      color: materialPreset === "clay" ? "#F1F5F9" : "#F8FAFC",
      roughness: 0.45,
      metalness: 0.12,
      wireframe,
    }),
    [materialPreset, wireframe]
  );

  return (
    <group ref={groupRef}>
      {shape === "camera" && (
        <group>
          {/* Main camera body */}
          <mesh castShadow receiveShadow position={[0, 0, 0]}>
            <boxGeometry args={[1.9, 1.15, 0.72]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          {/* Top rangefinder plate */}
          <mesh castShadow position={[0, 0.64, 0]}>
            <boxGeometry args={[1.82, 0.16, 0.66]} />
            <meshStandardMaterial {...neutralMatProps} />
          </mesh>
          {/* Shutter dial */}
          <mesh castShadow position={[0.62, 0.78, 0.05]}>
            <cylinderGeometry args={[0.14, 0.14, 0.12, 24]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
          {/* Grip */}
          <mesh castShadow position={[-0.76, -0.02, 0.12]}>
            <boxGeometry args={[0.34, 1.05, 0.78]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          {/* Outer lens barrel */}
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0.12, -0.04, 0.54]}>
            <cylinderGeometry args={[0.48, 0.5, 0.56, 36]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          {/* Coral lens focus ring */}
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0.12, -0.04, 0.64]}>
            <torusGeometry args={[0.47, 0.035, 16, 40]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
          {/* Glass lens element */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0.12, -0.04, 0.83]}>
            <cylinderGeometry args={[0.37, 0.37, 0.04, 32]} />
            <meshPhysicalMaterial
              color="#0F172A"
              roughness={0.08}
              metalness={0.2}
              clearcoat={1}
              wireframe={wireframe}
            />
          </mesh>
        </group>
      )}

      {shape === "chair" && (
        <group position={[0, -0.1, 0]}>
          {/* Seat */}
          <mesh castShadow position={[0, 0, 0]}>
            <boxGeometry args={[1.35, 0.14, 1.25]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          {/* Backrest */}
          <mesh castShadow position={[0, 0.62, -0.54]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[1.3, 1.1, 0.14]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          {/* Cushion */}
          <mesh castShadow position={[0, 0.1, 0.04]}>
            <boxGeometry args={[1.18, 0.09, 1.1]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
          {/* Four tapered legs */}
          {[
            [-0.55, -0.52, 0.5],
            [0.55, -0.52, 0.5],
            [-0.55, -0.52, -0.5],
            [0.55, -0.52, -0.5],
          ].map((pos, idx) => (
            <mesh key={idx} castShadow position={pos as [number, number, number]}>
              <cylinderGeometry args={[0.045, 0.03, 0.95, 16]} />
              <meshStandardMaterial {...neutralMatProps} />
            </mesh>
          ))}
        </group>
      )}

      {shape === "sneaker" && (
        <group rotation={[0, -0.35, 0]}>
          {/* Midsole */}
          <mesh castShadow position={[0, -0.36, 0]}>
            <boxGeometry args={[2.0, 0.28, 0.84]} />
            <meshStandardMaterial {...neutralMatProps} />
          </mesh>
          {/* Coral heel pod */}
          <mesh castShadow position={[-0.58, -0.34, 0]}>
            <boxGeometry args={[0.66, 0.3, 0.87]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
          {/* Upper body */}
          <mesh castShadow position={[-0.18, 0.06, 0]}>
            <boxGeometry args={[1.45, 0.62, 0.76]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          {/* Toe box */}
          <mesh castShadow position={[0.65, -0.06, 0]} rotation={[0, 0, -0.25]}>
            <cylinderGeometry args={[0.34, 0.38, 0.72, 24]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          {/* Collar accent */}
          <mesh castShadow position={[-0.64, 0.38, 0]}>
            <cylinderGeometry args={[0.34, 0.36, 0.22, 24]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
        </group>
      )}

      {shape === "drone" && (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.85, 0.24, 1.1]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          <mesh castShadow position={[0, -0.18, 0.35]}>
            <sphereGeometry args={[0.16, 20, 20]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
          {[
            [0.82, 0.06, 0.82],
            [-0.82, 0.06, 0.82],
            [0.82, 0.06, -0.82],
            [-0.82, 0.06, -0.82],
          ].map((pos, idx) => (
            <group key={idx}>
              <mesh
                castShadow
                position={[pos[0] * 0.5, 0.02, pos[2] * 0.5]}
                rotation={[0, idx % 2 === 0 ? -Math.PI / 4 : Math.PI / 4, 0]}
              >
                <boxGeometry args={[1.1, 0.07, 0.1]} />
                <meshStandardMaterial {...neutralMatProps} />
              </mesh>
              <mesh castShadow position={pos as [number, number, number]}>
                <torusGeometry args={[0.34, 0.035, 12, 28]} />
                <meshStandardMaterial {...accentMatProps} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {shape === "lamp" && (
        <group position={[0, -0.1, 0]}>
          <mesh castShadow position={[0, -0.82, 0]}>
            <cylinderGeometry args={[0.55, 0.62, 0.12, 32]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          <mesh castShadow position={[-0.22, -0.1, 0]} rotation={[0, 0, -0.2]}>
            <cylinderGeometry args={[0.045, 0.045, 1.45, 16]} />
            <meshStandardMaterial {...neutralMatProps} />
          </mesh>
          <mesh castShadow position={[0.18, 0.52, 0]} rotation={[0, 0, 0.38]}>
            <coneGeometry args={[0.52, 0.56, 32]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          <mesh position={[0.24, 0.34, 0]}>
            <sphereGeometry args={[0.15, 20, 20]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
        </group>
      )}

      {shape === "prototype" && (
        <group>
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.7, 0.22, 24, 48]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.55, 32]} />
            <meshStandardMaterial {...neutralMatProps} />
          </mesh>
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42, 0.06, 16, 36]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
        </group>
      )}

      {shape === "sculpture" && (
        <group>
          <mesh castShadow>
            <torusKnotGeometry args={[0.62, 0.2, 160, 28]} />
            <meshStandardMaterial {...mainMatProps} />
          </mesh>
          <mesh castShadow position={[0, -0.95, 0]}>
            <cylinderGeometry args={[0.55, 0.6, 0.14, 32]} />
            <meshStandardMaterial {...accentMatProps} />
          </mesh>
        </group>
      )}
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
          <ambientLight intensity={0.75} />
          <directionalLight position={[4, 6, 4]} intensity={1.45} castShadow />
          <directionalLight position={[-4, 2, -3]} intensity={0.55} color="#FF6B6B" />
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
