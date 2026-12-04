import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const GLASS_SPHERES = [
  {
    id: 1,
    size: 86,
    top: "12%",
    left: "8%",
    delay: 0,
    duration: 9,
    glow:
      "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.85) 0%, rgba(255,107,107,0.34) 36%, rgba(15,23,42,0.28) 78%, rgba(15,23,42,0.12) 100%)",
    shadow: "0 18px 42px -10px rgba(255, 107, 107, 0.28), inset 0 2px 10px rgba(255,255,255,0.65)",
  },
  {
    id: 2,
    size: 54,
    top: "22%",
    right: "14%",
    delay: 1.2,
    duration: 11,
    glow:
      "radial-gradient(circle at 32% 30%, rgba(255,255,255,0.88) 0%, rgba(30,58,138,0.36) 44%, rgba(255,107,107,0.28) 82%, rgba(15,23,42,0.16) 100%)",
    shadow: "0 16px 36px -10px rgba(15, 23, 42, 0.28), inset 0 2px 8px rgba(255,255,255,0.7)",
  },
  {
    id: 3,
    size: 118,
    top: "46%",
    left: "4%",
    delay: 0.6,
    duration: 13,
    glow:
      "radial-gradient(circle at 28% 26%, rgba(255,255,255,0.8) 0%, rgba(15,23,42,0.34) 45%, rgba(255,107,107,0.3) 84%, rgba(15,23,42,0.14) 100%)",
    shadow: "0 24px 50px -12px rgba(15, 23, 42, 0.26), inset 0 2px 12px rgba(255,255,255,0.6)",
  },
  {
    id: 4,
    size: 66,
    top: "58%",
    right: "7%",
    delay: 1.8,
    duration: 10,
    glow:
      "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.86) 0%, rgba(255,107,107,0.38) 42%, rgba(15,23,42,0.3) 82%, rgba(15,23,42,0.12) 100%)",
    shadow: "0 18px 40px -10px rgba(255, 107, 107, 0.3), inset 0 2px 10px rgba(255,255,255,0.7)",
  },
  {
    id: 5,
    size: 92,
    bottom: "14%",
    left: "16%",
    delay: 0.9,
    duration: 12,
    glow:
      "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.84) 0%, rgba(255,107,107,0.32) 38%, rgba(30,58,138,0.32) 78%, rgba(15,23,42,0.16) 100%)",
    shadow: "0 20px 46px -12px rgba(255, 107, 107, 0.25), inset 0 2px 10px rgba(255,255,255,0.65)",
  },
  {
    id: 6,
    size: 48,
    bottom: "24%",
    right: "22%",
    delay: 2.1,
    duration: 8.5,
    glow:
      "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.9) 0%, rgba(15,23,42,0.34) 46%, rgba(255,107,107,0.32) 85%, rgba(15,23,42,0.12) 100%)",
    shadow: "0 14px 32px -8px rgba(15, 23, 42, 0.24), inset 0 2px 8px rgba(255,255,255,0.7)",
  },
];

export const AmbientBackground: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [pointer, setPointer] = useState({ x: 50, y: 25, active: false });

  useEffect(() => {
    if (prefersReducedMotion) return;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (!isFinePointer) return;

    const handleMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      setPointer({ x, y, active: true });
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [prefersReducedMotion]);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
      {/* Base Pearl White / Deep Ink Navy backdrop */}
      <div className="absolute inset-0 bg-pearl dark:bg-ink-950 transition-colors duration-300" />

      {/* Subtle ambient dot mesh */}
      <div className="absolute inset-0 mesh-grid-bg opacity-65" />

      {/* Top-right large organic Ink Navy gradient blob */}
      <div
        className="absolute -top-44 -right-40 h-[560px] w-[560px] rounded-full opacity-[0.14] dark:opacity-[0.32] blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, #0F172A 0%, rgba(15, 23, 42, 0.5) 50%, transparent 75%)",
        }}
      />

      {/* Bottom-left large organic Ink Navy + Coral glow blob */}
      <div
        className="absolute -bottom-52 -left-44 h-[600px] w-[600px] rounded-full opacity-[0.14] dark:opacity-[0.3] blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 60% 45%, #0F172A 0%, rgba(255, 107, 107, 0.32) 48%, transparent 74%)",
        }}
      />

      {/* Desktop cursor spotlight */}
      {pointer.active && !prefersReducedMotion && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, rgba(255, 107, 107, 0.08), rgba(15, 23, 42, 0.04) 40%, transparent 70%)`,
          }}
        />
      )}

      {/* 6 Floating luminous Ink Navy & Electric Coral glass spheres */}
      {GLASS_SPHERES.map((sphere) => (
        <motion.div
          key={sphere.id}
          className="absolute rounded-full border border-pearl/45 dark:border-pearl/15"
          style={{
            width: sphere.size,
            height: sphere.size,
            top: sphere.top,
            left: sphere.left,
            right: sphere.right,
            bottom: sphere.bottom,
            background: sphere.glow,
            boxShadow: sphere.shadow,
            backdropFilter: "blur(10px)",
          }}
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  y: [0, -14, 0],
                  x: [0, 8, 0],
                }
          }
          transition={{
            duration: sphere.duration,
            repeat: Infinity,
            ease: "easeInOut",
            delay: sphere.delay,
          }}
        />
      ))}
    </div>
  );
};
