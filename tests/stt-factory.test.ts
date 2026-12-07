import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";
import { createSttProvider } from "../src/core/stt/factory.js";
import { MockSttProvider } from "../src/core/stt/mock.js";

describe("STT factory", () => {
  it("uses mock provider when mock mode is on", async () => {
    const provider = createSttProvider(loadConfig({ mock: true }));
    expect(provider).toBeInstanceOf(MockSttProvider);
    const result = await provider.transcribe({
      buffer: Buffer.from("abc"),
      filename: "clip.wav",
    });
    expect(result.provider).toBe("mock");
    expect(result.text.length).toBeGreaterThan(20);
  });
});
