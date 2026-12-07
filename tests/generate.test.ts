import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  applyApproval,
  assertCanGenerate,
} from "../src/core/approval.js";
import { generateBotScaffold } from "../src/core/generate.js";
import { buildMockRecommendation } from "../src/core/grok/mock-recommend.js";
import type { StudioSession } from "../src/core/types.js";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("generateBotScaffold", () => {
  it("writes config and runner only for approved sessions", async () => {
    const outputRoot = await mkdtemp(path.join(os.tmpdir(), "gbs-"));
    tempDirs.push(outputRoot);

    const recommendation = buildMockRecommendation({
      transcript: "csv slack monday",
      fileNames: ["sales.csv"],
    });
    let session: StudioSession = {
      id: "abcd1234-sess",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      mock: true,
      status: "recommended",
      files: [],
      recommendation,
    };

    const candidate = recommendation.candidates[0]!;
    session = applyApproval(session, {
      candidateId: candidate.id,
      acceptedToolIds: candidate.requiredTools.map((tool) => tool.id),
      explicitApproval: true,
      notes: "test",
    });
    const { candidate: approved, approval } = assertCanGenerate(session);

    const result = await generateBotScaffold({
      outputRoot,
      sessionId: session.id,
      candidate: approved,
      approval,
      recommendation,
    });

    const config = JSON.parse(
      await readFile(path.join(result.outputDir, "bot.config.json"), "utf8"),
    ) as { name: string; tools: Array<{ id: string }> };

    expect(result.botName).toBe(candidate.name);
    expect(config.name).toBe(candidate.name);
    expect(config.tools.length).toBe(candidate.requiredTools.length);
    expect(result.artifacts.map((a) => a.relativePath)).toContain("src/run.mjs");
  });
});
