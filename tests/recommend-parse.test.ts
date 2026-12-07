import { describe, expect, it } from "vitest";
import { extractJson } from "../src/core/grok/recommend.js";
import { buildMockRecommendation } from "../src/core/grok/mock-recommend.js";
import { recommendationPayloadSchema } from "../src/core/types.js";

describe("recommendation parsing", () => {
  it("validates mock recommendation payloads", () => {
    const payload = buildMockRecommendation({
      transcript: "I need help with GitHub issues and PR reviews",
      fileNames: ["notes.md"],
    });
    const parsed = recommendationPayloadSchema.parse(payload);
    expect(parsed.candidates.length).toBeGreaterThan(0);
    expect(parsed.candidates.length).toBeLessThanOrEqual(3);
  });

  it("extracts fenced JSON", () => {
    expect(extractJson('```json\n{"ok":true}\n```')).toEqual({ ok: true });
  });
});
