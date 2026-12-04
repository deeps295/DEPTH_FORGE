import React from "react";
import { Link } from "react-router-dom";
import { DepthForgeLogo } from "../brand/DepthForgeLogo";

export const PublicFooter: React.FC = () => {
  return (
    <footer className="bg-ink text-pearl border-t border-pearl/10">
      <div className="max-w-6xl mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1 space-y-3">
            <DepthForgeLogo variant="inverted" size="md" />
            <p className="text-xs text-pearl/65 leading-relaxed max-w-xs">
              Transform Images Into Dimensions. Turn ordinary images into immersive 3D creations with AI-powered reconstruction.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-pearl/50 mb-3">
              Product
            </h4>
            <ul className="space-y-2 text-sm text-pearl/80">
              <li>
                <Link to="/#how-it-works" className="hover:text-coral transition-colors">
                  Platform
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-coral transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-coral transition-colors">
                  Gallery
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-coral transition-colors">
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-pearl/50 mb-3">
              Resources
            </h4>
            <ul className="space-y-2 text-sm text-pearl/80">
              <li>
                <Link to="/app/help" className="hover:text-coral transition-colors">
                  Documentation
                </Link>
              </li>
              <li>
                <Link to="/app/help" className="hover:text-coral transition-colors">
                  Help
                </Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-coral transition-colors">
                  Community
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-coral transition-colors">
                  About
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-pearl/50 mb-3">
              Connect
            </h4>
            <ul className="space-y-2 text-sm text-pearl/80">
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-coral transition-colors"
                >
                  GitHub
                </a>
              </li>
              <li>
                <Link to="/community" className="hover:text-coral transition-colors">
                  Creator Showcase
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-coral transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-pearl/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-pearl/55">
          <p>© {new Date().getFullYear()} DepthForge. Built for next-generation 3D creators.</p>
          <p>Pearl White • Ink Navy • Electric Coral</p>
        </div>
      </div>
    </footer>
  );
};
