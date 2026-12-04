import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export const RevealOnScroll: React.FC<RevealProps> = ({
  children,
  className = "",
  delay = 0,
}) => {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "coral" | "navy" | "ghost";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  variant = "coral",
  size = "md",
  className = "",
  children,
  disabled,
  ...rest
}) => {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
    setOffset({ x: dx, y: dy });
  };

  const reset = () => setOffset({ x: 0, y: 0 });

  const variantClasses = {
    coral:
      "bg-coral text-pearl hover:bg-coral-600 shadow-coral border border-coral/20",
    navy: "bg-ink text-pearl hover:bg-ink-800 dark:bg-pearl dark:text-ink dark:hover:bg-pearl-200 shadow-soft border border-ink/10",
    ghost:
      "bg-pearl-50/75 dark:bg-ink-800/75 text-ink dark:text-pearl border border-ink/12 dark:border-pearl/15 hover:border-coral/50",
  }[variant];

  const sizeClasses = {
    sm: "px-4 py-2 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-7 py-3.5 text-sm",
  }[size];

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={reset}
      animate={prefersReducedMotion ? undefined : { x: offset.x, y: offset.y }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses} ${sizeClasses} ${className}`}
      {...(rest as any)}
    >
      {children}
    </motion.button>
  );
};
