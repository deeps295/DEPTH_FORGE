import type { QualityPresetId } from "../components/studio/StudioInputPanel";

export interface UserPreferences {
  defaultQuality: QualityPresetId;
  defaultOutputFormat: "glb" | "obj" | "stl";
  defaultRemoveBackground: boolean;
  defaultPreserveColors: boolean;
  defaultPublicVisibility: boolean;
}

const PREFS_KEY = "depthforge_user_preferences_v1";

export const DEFAULT_PREFERENCES: UserPreferences = {
  defaultQuality: "balanced",
  defaultOutputFormat: "glb",
  defaultRemoveBackground: true,
  defaultPreserveColors: true,
  defaultPublicVisibility: false,
};

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<UserPreferences>) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}
