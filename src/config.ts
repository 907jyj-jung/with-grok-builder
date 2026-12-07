import type { AppConfig } from "./types.js";

const DEFAULT_BASE_URL = "https://api.x.ai/v1";
const DEFAULT_MODEL = "grok-2-latest";

export interface CliFlags {
  mock?: boolean;
  dryRun?: boolean;
  model?: string;
}

export function loadConfig(flags: CliFlags = {}): AppConfig {
  const mock = Boolean(flags.mock) || process.env.GROK_TRIAGE_MOCK === "1";
  const dryRun = Boolean(flags.dryRun);
  const xaiApiKey = process.env.XAI_API_KEY;
  const githubToken = process.env.GITHUB_TOKEN;

  return {
    ...(xaiApiKey ? { xaiApiKey } : {}),
    xaiBaseUrl: process.env.XAI_BASE_URL || DEFAULT_BASE_URL,
    xaiModel: flags.model || process.env.XAI_MODEL || DEFAULT_MODEL,
    ...(githubToken ? { githubToken } : {}),
    mock,
    dryRun,
  };
}

export function resolveMode(config: AppConfig): "live" | "mock" | "dry-run" {
  if (config.mock) return "mock";
  if (config.dryRun) return "dry-run";
  return "live";
}

export function assertLiveKeys(config: AppConfig): void {
  if (config.mock || config.dryRun) return;
  if (!config.xaiApiKey) {
    throw new Error(
      "XAI_API_KEY is required for live mode. Set it in the environment, or pass --mock / --dry-run.",
    );
  }
}
