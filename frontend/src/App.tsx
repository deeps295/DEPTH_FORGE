import React, { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { LoadingScreen } from "./components/ui/LoadingScreen";

const LandingPage = lazy(() =>
  import("./pages/public/LandingPage").then((m) => ({ default: m.LandingPage }))
);
const FeaturesPage = lazy(() =>
  import("./pages/public/FeaturesPage").then((m) => ({ default: m.FeaturesPage }))
);
const GalleryPage = lazy(() =>
  import("./pages/public/GalleryPage").then((m) => ({ default: m.GalleryPage }))
);
const CommunityPage = lazy(() =>
  import("./pages/public/CommunityPage").then((m) => ({ default: m.CommunityPage }))
);
const PricingPage = lazy(() =>
  import("./pages/public/PricingPage").then((m) => ({ default: m.PricingPage }))
);
const AboutPage = lazy(() =>
  import("./pages/public/AboutPage").then((m) => ({ default: m.AboutPage }))
);
const LoginPage = lazy(() =>
  import("./pages/public/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import("./pages/public/SignupPage").then((m) => ({ default: m.SignupPage }))
);
const ForgotPasswordPage = lazy(() =>
  import("./pages/public/ForgotPasswordPage").then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);

const DashboardPage = lazy(() =>
  import("./pages/app/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const StudioPage = lazy(() =>
  import("./pages/app/StudioPage").then((m) => ({ default: m.StudioPage }))
);
const ProjectsPage = lazy(() =>
  import("./pages/app/ProjectsPage").then((m) => ({ default: m.ProjectsPage }))
);
const ProjectDetailPage = lazy(() =>
  import("./pages/app/ProjectDetailPage").then((m) => ({ default: m.ProjectDetailPage }))
);
const AppGalleryPage = lazy(() =>
  import("./pages/app/AppGalleryPage").then((m) => ({ default: m.AppGalleryPage }))
);
const HistoryPage = lazy(() =>
  import("./pages/app/HistoryPage").then((m) => ({ default: m.HistoryPage }))
);
const SettingsPage = lazy(() =>
  import("./pages/app/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);
const HelpPage = lazy(() =>
  import("./pages/app/HelpPage").then((m) => ({ default: m.HelpPage }))
);

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingScreen message="Loading DepthForge module..." />}>
            <Routes>
              {/* Public Website Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Protected Authenticated Workspace Routes */}
              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/studio"
                element={
                  <ProtectedRoute>
                    <StudioPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/projects"
                element={
                  <ProtectedRoute>
                    <ProjectsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/projects/:id"
                element={
                  <ProtectedRoute>
                    <ProjectDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/gallery"
                element={
                  <ProtectedRoute>
                    <AppGalleryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/history"
                element={
                  <ProtectedRoute>
                    <HistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/settings"
                element={
                  <ProtectedRoute>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/help"
                element={
                  <ProtectedRoute>
                    <HelpPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
