import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Cpu,
  Download,
  Eye,
  FileCheck2,
  Image as ImageIcon,
  MessageSquarePlus,
  Rocket,
  Sparkles,
  Upload,
} from "lucide-react";
import { AppLayout } from "../../components/layout/AppLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import { useAuth } from "../../context/AuthContext";
import { submitFeedback } from "../../lib/api";

const GUIDE_SECTIONS = [
  {
    icon: Rocket,
    title: "Getting Started",
    body: "Sign in to your workspace, open AI Studio from the left sidebar, upload an object photo, and click Generate 3D Model to produce a browser-inspectable mesh in seconds.",
  },
  {
    icon: Upload,
    title: "Uploading an Image",
    body: "Drag and drop or browse JPG or PNG images up to 15 MB (minimum 32×32px). Your original upload is always preserved untouched on the server.",
  },
  {
    icon: ImageIcon,
    title: "Image Preprocessing",
    body: "Enable automatic background removal (rembg when available, or adaptive GrabCut segmentation) and choose framing crops without altering original image colors.",
  },
  {
    icon: Sparkles,
    title: "AI Generation",
    body: "Choose Fast Draft, Balanced, or High Detail mesh presets, toggle colour preservation, and run reconstruction via TripoSR (on CUDA GPU hosts) or DepthForge's CPU Depth-to-Mesh engine.",
  },
  {
    icon: Eye,
    title: "3D Model Inspection",
    body: "Orbit, zoom, reset camera, enter fullscreen, toggle floor grid and wireframe (preserving original materials), and compare original vs generated colours side-by-side.",
  },
  {
    icon: Download,
    title: "Downloading Models",
    body: "Use the Bottom Action Bar in AI Studio or the Project Details page to download your model in GLB, OBJ, or STL format.",
  },
  {
    icon: FileCheck2,
    title: "Supported File Formats",
    body: "Input: JPG, JPEG, PNG (up to 15 MB). Output: GLB (binary glTF 2.0 with embedded UV texture atlas & PBR material), OBJ (Wavefront mesh), and STL (3D printing).",
  },
  {
    icon: Cpu,
    title: "TripoSR & Cloud GPU Setup",
    body: "On CPU-only environments, DepthForge runs its transparent Depth-to-Mesh pipeline. Connect a CUDA GPU host (~6 GB VRAM) following docs/CLOUD_GPU_TRIPOSR_SETUP.md to enable TripoSR.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Why does DepthForge preserve my original image separately from the preprocessed image?",
    a: "Preserving the untouched upload ensures you can always reset cropping, toggle background removal, and compare original foreground colours against the rendered 3D model without losing source detail.",
  },
  {
    q: "Can a single photograph reconstruct unseen back geometry perfectly?",
    a: "No. Single-image 3D reconstruction must infer hidden rear surfaces, unseen geometry, and exact physical material reflectance from visible front cues. DepthForge communicates this limitation transparently.",
  },
  {
    q: "What is the difference between GLB, OBJ, and STL exports?",
    a: "GLB embeds the 1024×512 UV texture atlas and PBR material directly in one binary file for web and Blender. OBJ exports mesh geometry for DCC tools. STL exports triangulated geometry for 3D printing slicers.",
  },
  {
    q: "How do I connect Supabase Auth, PostgreSQL, and private storage buckets?",
    a: "Run database/migrations/001_initial_schema.sql in your Supabase SQL Editor and add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env (plus SUPABASE_URL & SUPABASE_ANON_KEY in backend/.env).",
  },
  {
    q: "Why are failed generation attempts kept in Generation History?",
    a: "Preserving failed attempts alongside completed runs lets you inspect error messages, diagnose unsupported inputs, and click Retry directly from History.",
  },
];

export const HelpPage: React.FC = () => {
  const { user } = useAuth();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const [name, setName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [category, setCategory] = useState("General Feedback");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentId(null);
    if (message.trim().length < 5) {
      setError("Please enter at least 5 characters in your message.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitFeedback({
        name: name.trim() || "Creator",
        email: email.trim() || "creator@depthforge.local",
        category,
        message: message.trim(),
      });
      setSentId(res.id);
      setMessage("");
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Unable to submit feedback right now.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8 max-w-5xl">
        <div>
          <StatusBadge tone="coral">Documentation & Support</StatusBadge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl mt-1">
            Help & Support
          </h1>
          <p className="text-sm text-ink/65 dark:text-pearl/65 mt-1">
            Everything you need to upload images, inspect 3D reconstructions, and export assets.
          </p>
        </div>

        {/* Workflow Guide Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GUIDE_SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <GlassCard key={item.title} hoverable={false} className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-coral/12 text-coral flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-ink dark:text-pearl">{item.title}</h2>
                </div>
                <p className="text-xs text-ink/70 dark:text-pearl/70 leading-relaxed">
                  {item.body}
                </p>
              </GlassCard>
            );
          })}
        </div>

        {/* FAQ Accordion */}
        <GlassCard hoverable={false} className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-ink dark:text-pearl">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-ink/10 dark:divide-pearl/10">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.q} className="py-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-ink dark:text-pearl hover:text-coral transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-coral" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs text-ink/70 dark:text-pearl/70 leading-relaxed pr-6">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>

        {/* Feedback Form */}
        <GlassCard hoverable={false} className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-coral" />
            <h2 className="text-lg font-bold text-ink dark:text-pearl">Send Feedback</h2>
          </div>

          {sentId && (
            <div className="rounded-2xl border border-ink/15 dark:border-pearl/15 bg-pearl-200/75 dark:bg-ink-800/75 px-4 py-3 text-xs text-ink dark:text-pearl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-coral shrink-0" />
              <span>Thank you! Your feedback has been recorded (reference: {sentId.slice(0, 8)}).</span>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-xs text-coral">
              {error}
            </div>
          )}

          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="px-3.5 py-2 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
                required
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="px-3.5 py-2 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
                required
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3.5 py-2 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
              >
                <option value="General Feedback">General Feedback</option>
                <option value="Reconstruction Quality">Reconstruction Quality</option>
                <option value="Feature Request">Feature Request</option>
                <option value="Bug Report">Bug Report</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your question, issue, or feature suggestion..."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
              required
            />
            <MagneticButton type="submit" variant="coral" disabled={submitting}>
              {submitting ? "Sending..." : "Submit Feedback"}
            </MagneticButton>
          </form>
        </GlassCard>
      </div>
    </AppLayout>
  );
};
