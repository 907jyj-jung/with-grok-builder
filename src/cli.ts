#!/usr/bin/env node
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadConfig } from "./config.js";
import {
  applyApproval,
  assertCanGenerate,
  parseApprovalRequest,
} from "./core/approval.js";
import { extractTextFromUpload } from "./core/files.js";
import { generateBotScaffold } from "./core/generate.js";
import { recommendBots } from "./core/grok/recommend.js";
import { createSttProvider } from "./core/stt/factory.js";
import { sessionStore } from "./session/store.js";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const mock = args.includes("--mock") || !process.env.XAI_API_KEY;
  const config = loadConfig({ mock });

  if (args[0] === "demo" || args.length === 0) {
    await runDemo(config.mock);
    return;
  }

  if (args[0] === "serve") {
    const { createApp } = await import("./server/app.js");
    const app = createApp(config);
    app.listen(config.port, config.host, () => {
      console.log(
        `Grok Bot Studio listening on http://${config.host}:${config.port} (mock=${config.mock})`,
      );
    });
    return;
  }

  console.log(`Usage:
  grok-bot-studio demo [--mock]
  grok-bot-studio serve [--mock]
`);
  process.exit(1);
}

async function runDemo(mock: boolean): Promise<void> {
  const config = loadConfig({ mock: true });
  const session = sessionStore.create(true);

  const sampleCsv = [
    "week,revenue,churn",
    "2026-W09,12000,0.02",
    "2026-W10,11850,0.03",
    "2026-W11,13100,0.025",
  ].join("\n");

  const file = extractTextFromUpload({
    originalName: "sales.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(sampleCsv, "utf8"),
  });

  const stt = createSttProvider(config);
  const transcript = await stt.transcribe({
    buffer: Buffer.from("mock-audio"),
    filename: "voice.wav",
    mimeType: "audio/wav",
  });

  let current = sessionStore.save({
    ...session,
    transcript: {
      text: transcript.text,
      provider: transcript.provider,
      source: "upload",
    },
    files: [file],
  });

  const recommendation = await recommendBots({
    config,
    transcript: transcript.text,
    files: current.files,
  });
  current = sessionStore.save({
    ...current,
    recommendation,
    status: "recommended",
  });

  const candidate = recommendation.candidates[0]!;
  console.log("Recommended bots:");
  for (const item of recommendation.candidates) {
    console.log(`- ${item.name} (${item.id}): ${item.summary}`);
  }

  try {
    assertCanGenerate(current);
    throw new Error("expected approval gate to block generation");
  } catch (error) {
    console.log(`Approval gate blocked early generate: ${(error as Error).message}`);
  }

  const approval = parseApprovalRequest({
    candidateId: candidate.id,
    acceptedToolIds: candidate.requiredTools.map((tool) => tool.id),
    explicitApproval: true,
    notes: "CLI demo approval",
  });
  current = sessionStore.save(applyApproval(current, approval));

  const { candidate: approvedCandidate, approval: record } =
    assertCanGenerate(current);
  const result = await generateBotScaffold({
    outputRoot: config.outputRoot,
    sessionId: current.id,
    candidate: approvedCandidate,
    approval: record,
    recommendation,
  });

  await mkdir(path.dirname(path.join(result.outputDir, "demo-note.txt")), {
    recursive: true,
  });
  await writeFile(
    path.join(result.outputDir, "demo-note.txt"),
    `Generated in mock=${mock} mode\n`,
    "utf8",
  );

  const configJson = await readFile(
    path.join(result.outputDir, "bot.config.json"),
    "utf8",
  );
  console.log(`\nGenerated: ${result.outputDir}`);
  console.log(`Artifacts: ${result.artifacts.map((a) => a.relativePath).join(", ")}`);
  console.log(`bot.config.json bytes: ${Buffer.byteLength(configJson)}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
