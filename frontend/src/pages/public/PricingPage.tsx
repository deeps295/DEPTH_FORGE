import React from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";

const PLANS = [
  {
    name: "Creator Free",
    price: "\$0",
    period: "Local & Sandbox",
    highlight: false,
    description: "Run DepthForge image-to-3D reconstruction locally with full GLB, OBJ, and STL exports.",
    features: [
      "CPU-compatible Depth-to-Mesh reconstruction",
      "Interactive Three.js inspector",
      "GLB, OBJ & STL exports",
      "Personal project workspace",
    ],
  },
  {
    name: "Studio Pro",
    price: "\$19",
    period: "per month (Planned)",
    highlight: true,
    description: "Designed for teams connecting GPU-accelerated TripoSR endpoints and cloud storage.",
    features: [
      "Priority GPU TripoSR inference",
      "Supabase cloud asset storage",
      "Higher-density mesh resolution",
      "Upcoming AR preview & team sharing",
    ],
  },
  {
    name: "Academic & Lab",
    price: "Custom",
    period: "Self-hosted",
    highlight: false,
    description: "Deploy DepthForge on campus or studio servers with your own Supabase instance.",
    features: [
      "Full FastAPI + React codebase",
      "PostgreSQL + Row Level Security schema",
      "Custom model weight configuration",
      "Unlimited local reconstructions",
    ],
  },
];

export const PricingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <StatusBadge tone="coral">Transparent Plans</StatusBadge>
          <h1 className="text-4xl font-extrabold text-ink dark:text-pearl">
            Simple plans for creators and studios.
          </h1>
          <p className="text-ink/70 dark:text-pearl/70">
            Start immediately with the free Creator workspace — no credit card required.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <GlassCard
              key={plan.name}
              className={`p-7 flex flex-col justify-between gap-6 ${
                plan.highlight ? "ring-2 ring-coral" : ""
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-ink dark:text-pearl">{plan.name}</h3>
                  {plan.highlight && <StatusBadge tone="coral">Recommended</StatusBadge>}
                </div>
                <div>
                  <span className="text-4xl font-extrabold text-ink dark:text-pearl">
                    {plan.price}
                  </span>
                  <span className="text-xs text-ink/60 dark:text-pearl/60 ml-2">
                    {plan.period}
                  </span>
                </div>
                <p className="text-sm text-ink/70 dark:text-pearl/70">{plan.description}</p>
                <ul className="space-y-2.5 pt-2">
                  {plan.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 text-sm text-ink/80 dark:text-pearl/80"
                    >
                      <Check className="w-4 h-4 text-coral shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <MagneticButton
                variant={plan.highlight ? "coral" : "navy"}
                onClick={() => navigate("/signup")}
                className="w-full"
              >
                Get Started
              </MagneticButton>
            </GlassCard>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
};
