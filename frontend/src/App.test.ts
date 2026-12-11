import { describe, expect, it } from "vitest";
import { SAMPLE_SHOWCASE_ASSETS } from "./data/sampleAssets";
import { PUBLIC_NAV_LINKS, APP_NAV_LINKS } from "./config/navigation";
import {
  buildQuantizedColorHistogram,
  computeHistogramSimilarityPercent,
} from "./lib/colorSimilarity";
import { DEFAULT_PREFERENCES } from "./lib/preferences";

describe("DepthForge Configuration & Assets", () => {
  it("contains only DepthForge branding and valid sample assets", () => {
    expect(SAMPLE_SHOWCASE_ASSETS.length).toBeGreaterThanOrEqual(7);
    for (const asset of SAMPLE_SHOWCASE_ASSETS) {
      expect(asset.assetType).toBe("sample_procedural");
      expect(asset.title.toLowerCase()).not.toContain("transform2shape");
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
