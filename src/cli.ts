#!/usr/bin/env node
import { Command } from "commander";
import { runIssuesCommand } from "./commands/issues.js";
import { runPrCommand } from "./commands/pr.js";

const program = new Command();

program
  .name("grok-triage")
  .description(
    "Triage GitHub issues and summarize PR reviews with xAI Grok (OpenAI-compatible API)",
  )
  .version("1.0.0");

program
  .command("issues")
  .description("Fetch open issues and generate a Grok triage report")
  .argument("<repo>", "owner/repo or GitHub URL")
  .option("-l, --limit <n>", "max open issues to analyze", (value) => Number(value), 10)
  .option("--mock", "use fixture data and mock Grok output (no API keys)", false)
  .option("--dry-run", "fetch real GitHub data but skip Grok API calls", false)
  .option("--model <name>", "override XAI model id")
  .option("--format <type>", "text | json", "text")
  .option("--json", "shorthand for --format json", false)
  .action(async (repo: string, options) => {
    try {
      const output = await runIssuesCommand({
        repo,
        limit: options.limit,
        mock: options.mock,
        dryRun: options.dryRun,
        model: options.model,
        format: options.format,
        json: options.json,
      });
      console.log(output);
    } catch (error) {
      fail(error);
    }
  });

program
  .command("pr")
  .description("Fetch a pull request and generate a Grok review summary")
  .argument("<repo>", "owner/repo or GitHub URL")
  .argument("<number>", "pull request number", (value) => Number(value))
  .option("--mock", "use fixture data and mock Grok output (no API keys)", false)
  .option("--dry-run", "fetch real GitHub data but skip Grok API calls", false)
  .option("--model <name>", "override XAI model id")
  .option("--format <type>", "text | json", "text")
  .option("--json", "shorthand for --format json", false)
  .action(async (repo: string, number: number, options) => {
    try {
      const output = await runPrCommand({
        repo,
        number,
        mock: options.mock,
        dryRun: options.dryRun,
        model: options.model,
        format: options.format,
        json: options.json,
      });
      console.log(output);
    } catch (error) {
      fail(error);
    }
  });

program.parseAsync(process.argv).catch((error) => {
  fail(error);
});

function fail(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
}
