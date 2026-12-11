import { describe, expect, it } from "vitest";
import { GALLERY_CATEGORIES, SAMPLE_SHOWCASE_ASSETS } from "./data/sampleAssets";
import { buildCatalogModel } from "./components/three/builders";
import { PUBLIC_NAV_LINKS, APP_NAV_LINKS } from "./config/navigation";
import {
  buildQuantizedColorHistogram,
  computeHistogramSimilarityPercent,
} from "./lib/colorSimilarity";
import { DEFAULT_PREFERENCES } from "./lib/preferences";

describe("DepthForge Configuration & Assets", () => {
  it("contains only DepthForge branding and >= 20 unique 3D sample assets per category", () => {
    const categories = GALLERY_CATEGORIES.filter((c) => c !== "All");
    expect(SAMPLE_SHOWCASE_ASSETS.length).toBeGreaterThanOrEqual(160);

    const seenIds = new Set<string>();
    const seenShapes = new Set<string>();

    for (const cat of categories) {
      const inCategory = SAMPLE_SHOWCASE_ASSETS.filter((a) => a.category === cat);
      expect(inCategory.length).toBeGreaterThanOrEqual(20);
    }

    for (const asset of SAMPLE_SHOWCASE_ASSETS) {
      expect(asset.assetType).toBe("sample_procedural");
      expect(asset.title.toLowerCase()).not.toContain("transform2shape");
      expect(seenIds.has(asset.id)).toBe(false);
      expect(seenShapes.has(asset.presetShape)).toBe(false);
      seenIds.add(asset.id);
      seenShapes.add(asset.presetShape);

      const built = buildCatalogModel(asset.presetShape, "studio", false);
      expect(built.children.length).toBeGreaterThan(0);
    }
  });

  it("defines expected public and authenticated routes", () => {
    const publicPaths = PUBLIC_NAV_LINKS.map((l) => l.to);
    expect(publicPaths).toContain("/");
    expect(publicPaths).toContain("/features");
    expect(publicPaths).toContain("/gallery");
    expect(publicPaths).not.toContain("/pricing");
    expect(publicPaths).toContain("/about");

    const appPaths = APP_NAV_LINKS.map((l) => l.to);
    expect(appPaths).toContain("/app");
    expect(appPaths).toContain("/app/studio");
    expect(appPaths).toContain("/app/projects");
    expect(appPaths).toContain("/app/history");
  });

  it("computes genuine colour histogram similarity accurately", () => {
    // Build 40 coral pixels (#FF6B6B) and 40 ink navy pixels (#0F172A)
    const makePixels = (r: number, g: number, b: number, count = 40) => {
      const arr = new Uint8ClampedArray(count * 4);
      for (let i = 0; i < count; i += 1) {
        arr[i * 4] = r;
        arr[i * 4 + 1] = g;
        arr[i * 4 + 2] = b;
        arr[i * 4 + 3] = 255;
      }
      return arr;
    };

    const coralHist = buildQuantizedColorHistogram(makePixels(255, 107, 107));
    const coralHist2 = buildQuantizedColorHistogram(makePixels(250, 102, 105));
    const navyHist = buildQuantizedColorHistogram(makePixels(15, 23, 42));

    expect(coralHist).not.toBeNull();
    expect(coralHist2).not.toBeNull();
    expect(navyHist).not.toBeNull();

    expect(computeHistogramSimilarityPercent(coralHist!, coralHist2!)).toBe(100);
    expect(computeHistogramSimilarityPercent(coralHist!, navyHist!)).toBe(0);
  });

  it("provides sensible default user generation preferences", () => {
    expect(DEFAULT_PREFERENCES.defaultQuality).toBe("balanced");
    expect(DEFAULT_PREFERENCES.defaultOutputFormat).toBe("glb");
    expect(DEFAULT_PREFERENCES.defaultRemoveBackground).toBe(true);
    expect(DEFAULT_PREFERENCES.defaultPreserveColors).toBe(true);
  });
});
