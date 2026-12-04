import React from "react";
import { DepthForgeLogo } from "../brand/DepthForgeLogo";

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = "Preparing dimensional workspace...",
}) => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-pearl dark:bg-ink-950 px-6">
      <div className="glass-card rounded-[24px] px-8 py-8 flex flex-col items-center gap-4 text-center max-w-sm">
        <DepthForgeLogo size="lg" />
        <div className="relative h-10 w-10 mt-1">
          <span className="absolute inset-0 rounded-full border-2 border-ink/10 dark:border-pearl/10" />
          <span className="absolute inset-0 rounded-full border-2 border-t-coral border-r-transparent border-b-transparent border-l-transparent animate-spin" />
        </div>
        <p className="text-sm font-medium text-ink/75 dark:text-pearl/75">{message}</p>
      </div>
    </div>
  );
};
