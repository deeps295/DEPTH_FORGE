import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = "",
  hoverable = true,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      whileHover={
        hoverable && !prefersReducedMotion
          ? { y: -4, transition: { duration: 0.25, ease: "easeOut" } }
          : undefined
      }
      className={`glass-card rounded-[22px] transition-shadow duration-300 ${
        hoverable ? "hover:shadow-glass hover:border-coral/25" : ""
      } ${className}`}
    >
      {children}
    </motion.div>
  );
};
