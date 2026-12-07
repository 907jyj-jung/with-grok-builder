import { assertLiveKeys, loadConfig, resolveMode } from "../config.js";
import { GitHubClient } from "../github/client.js";
import { parseRepo } from "../github/parse-repo.js";
import { GrokClient } from "../grok/client.js";
import {
  formatPullRequestReport,
  type OutputFormat,
} from "../report/format.js";

export interface PrCommandOptions {
  repo: string;
  number: number;
  mock?: boolean;
  dryRun?: boolean;
  model?: string;
  format?: OutputFormat;
  json?: boolean;
}

export async function runPrCommand(
  options: PrCommandOptions,
): Promise<string> {
  const config = loadConfig({
    ...(options.mock !== undefined ? { mock: options.mock } : {}),
    ...(options.dryRun !== undefined ? { dryRun: options.dryRun } : {}),
    ...(options.model !== undefined ? { model: options.model } : {}),
  });
  assertLiveKeys(config);

  if (!Number.isInteger(options.number) || options.number <= 0) {
    throw new Error("Pull request number must be a positive integer.");
  }

  const ref = parseRepo(options.repo);
  const useFixtureData = config.mock;
  const github = new GitHubClient({
    ...(config.githubToken ? { token: config.githubToken } : {}),
    mock: useFixtureData,
  });
  const grok = new GrokClient({
    ...(config.xaiApiKey ? { apiKey: config.xaiApiKey } : {}),
    baseUrl: config.xaiBaseUrl,
    model: config.xaiModel,
    mock: config.mock,
    dryRun: config.dryRun,
  });

  const pr = await github.getPullRequest(ref, options.number);
  const report = await grok.reviewPullRequest(ref, pr);
  report.mode = resolveMode(config);

  const format: OutputFormat =
    options.json || options.format === "json" ? "json" : "text";
  return formatPullRequestReport(report, format);
}
