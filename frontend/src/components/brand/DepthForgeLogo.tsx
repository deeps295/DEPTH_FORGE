import React from "react";

interface DepthForgeLogoProps {
  variant?: "default" | "inverted";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export const DepthForgeLogo: React.FC<DepthForgeLogoProps> = ({
  variant = "default",
  size = "md",
  showTagline = false,
}) => {
  const iconDim = size === "sm" ? 28 : size === "lg" ? 40 : 34;
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";
  const isInverted = variant === "inverted";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer dimensional cube frame */}
        <path
          d="M20 4L34 12V28L20 36L6 28V12L20 4Z"
          className={
            isInverted
              ? "stroke-pearl fill-ink-800/60"
              : "stroke-ink dark:stroke-pearl fill-pearl dark:fill-ink-800/80"
          }
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Inner isometric dimension facets */}
        <path
          d="M20 4V20M20 20L34 12M20 20L6 12"
          className={isInverted ? "stroke-pearl/70" : "stroke-ink/70 dark:stroke-pearl/70"}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Subtle depth plane */}
        <path
          d="M20 20V36"
          className={isInverted ? "stroke-pearl/45" : "stroke-ink/40 dark:stroke-pearl/40"}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        {/* Electric Coral dimensional core accent */}
        <circle cx="20" cy="20" r="3.8" fill="#FF6B6B" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-bold tracking-tight ${textSize} ${
            isInverted ? "text-pearl" : "text-ink dark:text-pearl"
          }`}
        >
          Depth<span className="text-coral">Forge</span>
        </span>
        {showTagline && (
          <span
            className={`text-[10px] font-medium tracking-wider uppercase mt-0.5 ${
              isInverted ? "text-pearl/70" : "text-ink/60 dark:text-pearl/60"
            }`}
          >
            Transform Images Into Dimensions
          </span>
        )}
      </div>
    </div>
  );
};
