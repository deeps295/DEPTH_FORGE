import React from "react";

interface StatusBadgeProps {
  tone?: "coral" | "navy" | "neutral";
  children: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = "neutral",
  children,
  className = "",
}) => {
  const styles = {
    coral:
      "bg-coral/12 text-coral border-coral/25 dark:bg-coral/20 dark:text-coral-200",
    navy: "bg-ink text-pearl border-ink dark:bg-pearl dark:text-ink",
    neutral:
      "bg-pearl-200/80 text-ink/80 border-ink/10 dark:bg-ink-800 dark:text-pearl/80 dark:border-pearl/12",
  }[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide ${styles} ${className}`}
    >
      {children}
    </span>
  );
};
