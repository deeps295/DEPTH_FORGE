export const PUBLIC_NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "Platform", to: "/#how-it-works" },
  { label: "Features", to: "/features" },
  { label: "Gallery", to: "/gallery" },
  { label: "Community", to: "/community" },
  { label: "Pricing", to: "/pricing" },
  { label: "About", to: "/about" },
] as const;

export const APP_MAIN_NAV_LINKS = [
  { label: "Home", to: "/app", icon: "Home" },
  { label: "AI Studio", to: "/app/studio", icon: "Sparkles" },
  { label: "My Projects", to: "/app/projects", icon: "FolderKanban" },
  { label: "3D Gallery", to: "/app/gallery", icon: "Boxes" },
  { label: "History", to: "/app/history", icon: "History" },
] as const;

export const APP_OTHER_NAV_LINKS = [
  { label: "Settings", to: "/app/settings", icon: "Settings" },
  { label: "Help & Support", to: "/app/help", icon: "LifeBuoy" },
] as const;

export const APP_NAV_LINKS = [...APP_MAIN_NAV_LINKS, ...APP_OTHER_NAV_LINKS] as const;
