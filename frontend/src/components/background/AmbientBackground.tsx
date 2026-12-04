import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const GLASS_SPHERES = [
  { id: 1, size: 76, top: "12%", left: "8%", delay: 0, duration: 9 },
  { id: 2, size: 46, top: "24%", right: "14%", delay: 1.2, duration: 11 },
  { id: 3, size: 110, top: "48%", left: "4%", delay: 0.6, duration: 13 },
  { id: 4, size: 58, top: "62%", right: "8%", delay: 1.8, duration: 10 },
  { id: 5, size: 84, bottom: "16%", left: "18%", delay: 0.9, duration: 12 },
  { id: 6, size: 42, bottom: "26%", right: "24%", delay: 2.1, duration: 8.5 },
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
        className="absolute -top-44 -right-40 h-[560px] w-[560px] rounded-full opacity-[0.11] dark:opacity-[0.28] blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, #0F172A 0%, rgba(15, 23, 42, 0.45) 50%, transparent 75%)",
        }}
      />

      {/* Bottom-left large organic Ink Navy + subtle coral glow blob */}
      <div
        className="absolute -bottom-52 -left-44 h-[600px] w-[600px] rounded-full opacity-[0.1] dark:opacity-[0.26] blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 60% 45%, #0F172A 0%, rgba(255, 107, 107, 0.24) 48%, transparent 74%)",
        }}
      />

      {/* Desktop cursor spotlight */}
      {pointer.active && !prefersReducedMotion && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, rgba(255, 107, 107, 0.06), rgba(15, 23, 42, 0.03) 40%, transparent 70%)`,
          }}
        />
      )}

      {/* 6 Floating translucent glass spheres */}
      {GLASS_SPHERES.map((sphere) => (
        <motion.div
          key={sphere.id}
          className="absolute rounded-full border border-ink/10 dark:border-pearl/10 shadow-soft"
          style={{
            width: sphere.size,
            height: sphere.size,
            top: sphere.top,
            left: sphere.left,
            right: sphere.right,
            bottom: sphere.bottom,
            background:
              "linear-gradient(135deg, rgba(255,255,255,0.62) 0%, rgba(248,250,252,0.18) 55%, rgba(15,23,42,0.06) 100%)",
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
