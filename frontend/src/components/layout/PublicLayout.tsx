import React from "react";
import { AmbientBackground } from "../background/AmbientBackground";
import { PublicNavbar } from "./PublicNavbar";
import { PublicFooter } from "./PublicFooter";

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col relative">
      <AmbientBackground />
      <PublicNavbar />
      <main className="flex-1 pt-24">{children}</main>
      <PublicFooter />
    </div>
  );
};
