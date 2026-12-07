import { afterEach, describe, expect, it } from "vitest";
import {
  assertLiveKeys,
  loadConfig,
  resolveMode,
} from "../src/config.js";

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("loadConfig", () => {
  it("defaults to live settings from env", () => {
    process.env.XAI_API_KEY = "xai-test";
    process.env.XAI_MODEL = "grok-test";
    delete process.env.GROK_TRIAGE_MOCK;

    const config = loadConfig();
    expect(config.xaiApiKey).toBe("xai-test");
    expect(config.xaiModel).toBe("grok-test");
    expect(config.mock).toBe(false);
    expect(resolveMode(config)).toBe("live");
  });

  it("enables mock via flag or env", () => {
    process.env.GROK_TRIAGE_MOCK = "1";
    expect(loadConfig().mock).toBe(true);
    delete process.env.GROK_TRIAGE_MOCK;
    expect(loadConfig({ mock: true }).mock).toBe(true);
  });
});

describe("assertLiveKeys", () => {
  it("throws when live mode lacks XAI_API_KEY", () => {
    delete process.env.XAI_API_KEY;
    const config = loadConfig();
    expect(() => assertLiveKeys(config)).toThrow(/XAI_API_KEY/);
  });

  it("allows mock and dry-run without keys", () => {
    delete process.env.XAI_API_KEY;
    expect(() => assertLiveKeys(loadConfig({ mock: true }))).not.toThrow();
    expect(() => assertLiveKeys(loadConfig({ dryRun: true }))).not.toThrow();
  });
});
