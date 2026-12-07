import { assertLiveKeys, loadConfig, resolveMode } from "../config.js";
import { GitHubClient } from "../github/client.js";
import { parseRepo } from "../github/parse-repo.js";
import { GrokClient } from "../grok/client.js";
import {
  formatIssueReport,
  type OutputFormat,
} from "../report/format.js";

export interface IssuesCommandOptions {
  repo: string;
  limit?: number;
  mock?: boolean;
  dryRun?: boolean;
  model?: string;
  format?: OutputFormat;
  json?: boolean;
}

export async function runIssuesCommand(
  options: IssuesCommandOptions,
): Promise<string> {
  const config = loadConfig({
    ...(options.mock !== undefined ? { mock: options.mock } : {}),
    ...(options.dryRun !== undefined ? { dryRun: options.dryRun } : {}),
    ...(options.model !== undefined ? { model: options.model } : {}),
  });
  assertLiveKeys(config);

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

  const issues = await github.listOpenIssues(ref, options.limit ?? 10);
  const report = await grok.triageIssues(ref, issues);
  report.mode = resolveMode(config);

  const format: OutputFormat =
    options.json || options.format === "json" ? "json" : "text";
  return formatIssueReport(report, format);
}
