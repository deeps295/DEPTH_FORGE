import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Rotate3d } from "lucide-react";
import { buildCatalogModel } from "./builders";
import { ModelViewer } from "./ModelViewer3D";

const thumbnailCache = new Map<string, string>();
const renderQueue: Array<{ shape: string; resolve: (url: string) => void }> = [];
let queueRunning = false;

interface OffscreenStudio {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  root: THREE.Group;
}

let sharedStudio: OffscreenStudio | null = null;

function getStudio(): OffscreenStudio | null {
  if (typeof document === "undefined") return null;
  if (sharedStudio) return sharedStudio;
  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(440, 320, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const ambient = new THREE.AmbientLight(0xffffff, 1.15);
    const key = new THREE.DirectionalLight(0xffffff, 1.55);
    key.position.set(4, 6, 5);
    const fill = new THREE.DirectionalLight(0xe2e8f0, 0.75);
    fill.position.set(-4, 2.5, -3);
    const rim = new THREE.DirectionalLight(0xf8fafc, 0.55);
    rim.position.set(0, -3, 4);
    scene.add(ambient, key, fill, rim);

    // Subtle soft studio contact disc underneath objects
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
      grad.addColorStop(0, "rgba(15, 23, 42, 0.24)");
      grad.addColorStop(0.6, "rgba(15, 23, 42, 0.08)");
      grad.addColorStop(1, "rgba(15, 23, 42, 0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 128, 128);
      const sTex = new THREE.CanvasTexture(shadowCanvas);
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 2.6),
        new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false })
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -0.98;
      scene.add(shadowPlane);
    }

    const root = new THREE.Group();
    scene.add(root);

    const camera = new THREE.PerspectiveCamera(38, 440 / 320, 0.1, 30);
    camera.position.set(1.85, 1.25, 2.45);
    camera.lookAt(0, -0.04, 0);

    sharedStudio = { renderer, scene, camera, root };
    return sharedStudio;
  } catch {
    return null;
  }
}

function flushQueue(): void {
  if (queueRunning) return;
  queueRunning = true;

  const step = () => {
    const studio = getStudio();
    if (!studio) {
      while (renderQueue.length) {
        const job = renderQueue.shift();
        job?.resolve("");
      }
      queueRunning = false;
      return;
    }

    let processed = 0;
    while (renderQueue.length > 0 && processed < 2) {
      const job = renderQueue.shift();
      if (!job) break;
      const existing = thumbnailCache.get(job.shape);
      if (existing) {
        job.resolve(existing);
        continue;
      }

      while (studio.root.children.length > 0) {
        studio.root.remove(studio.root.children[0]);
      }
      const meshGroup = buildCatalogModel(job.shape, "studio", false);
      if (job.shape === "camera") {
        meshGroup.rotation.y = 0.25;
      } else if (job.shape === "sneaker") {
        meshGroup.rotation.y = -0.2;
      }
      studio.root.add(meshGroup);
      studio.renderer.render(studio.scene, studio.camera);
      const url = studio.renderer.domElement.toDataURL("image/png");
      thumbnailCache.set(job.shape, url);
      job.resolve(url);
      processed += 1;
    }

    if (renderQueue.length > 0) {
      requestAnimationFrame(step);
    } else {
      queueRunning = false;
    }
  };

  requestAnimationFrame(step);
}

function enqueueSnapshot(shape: string): Promise<string> {
  const cached = thumbnailCache.get(shape);
  if (cached) return Promise.resolve(cached);
  return new Promise((resolve) => {
    renderQueue.push({ shape, resolve });
    flushQueue();
  });
}

interface SampleCardPreviewProps {
  shape: string;
  title: string;
  heightClass?: string;
  onInspect3D?: () => void;
}

/**
 * Renders an instant 3D WebGL snapshot for large 160-item galleries (avoiding WebGL
 * context exhaustion) and switches to a live interactive 3D viewport on demand.
 */
export const SampleCardPreview: React.FC<SampleCardPreviewProps> = ({
  shape,
  title,
  heightClass = "h-56",
  onInspect3D,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [snapshotUrl, setSnapshotUrl] = useState<string>(() => thumbnailCache.get(shape) || "");
  const [inView, setInView] = useState(false);
  const [interactiveInline, setInteractiveInline] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "260px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const cached = thumbnailCache.get(shape);
    if (cached) {
      setSnapshotUrl(cached);
      return;
    }
    if (!inView) return;
    void enqueueSnapshot(shape).then((url) => {
      if (active && url) setSnapshotUrl(url);
    });
    return () => {
      active = false;
    };
  }, [shape, inView]);

  if (interactiveInline) {
    return (
      <div className="relative">
        <ModelViewer
          sampleShape={shape}
          autoRotate
          showGrid={false}
          heightClass={heightClass}
        />
        <button
          type="button"
          onClick={() => setInteractiveInline(false)}
          className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full glass-panel text-[10px] font-semibold text-ink dark:text-pearl hover:text-coral transition-colors"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={onInspect3D}
      className={`group relative w-full ${heightClass} rounded-[18px] overflow-hidden border border-ink/10 dark:border-pearl/10 bg-gradient-to-br from-pearl-100 via-pearl to-pearl-200/75 dark:from-ink-900 dark:via-ink-950 dark:to-ink-800/80 ${
        onInspect3D ? "cursor-pointer" : ""
      }`}
    >
      {snapshotUrl ? (
        <img
          src={snapshotUrl}
          alt={`${title} 3D model`}
          loading="lazy"
          className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <span className="w-5 h-5 rounded-full border-2 border-coral border-t-transparent animate-spin" />
        </div>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setInteractiveInline(true);
        }}
        title="Spin live in 3D"
        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-panel text-[10px] font-semibold text-ink/80 dark:text-pearl/85 hover:text-coral transition-colors"
      >
        <Rotate3d className="w-3 h-3 text-coral" />
        Spin 3D
      </button>
    </div>
  );
};
