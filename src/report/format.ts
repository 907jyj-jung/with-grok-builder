import chalk from "chalk";
import type {
  IssueTriageReport,
  PullRequestReviewReport,
} from "../types.js";

export type OutputFormat = "text" | "json";

export function formatIssueReport(
  report: IssueTriageReport,
  format: OutputFormat,
): string {
  if (format === "json") {
    return JSON.stringify(report, null, 2);
  }

  const lines: string[] = [];
  lines.push(chalk.bold(`Issue triage · ${report.repository}`));
  lines.push(
    `mode=${report.mode}  model=${report.model}  issues=${report.issuesAnalyzed}  at=${report.generatedAt}`,
  );
  lines.push("");

  if (report.results.length === 0) {
    lines.push("No open issues to triage.");
    return lines.join("\n");
  }

  for (const item of report.results) {
    lines.push(
      `${priorityColor(item.priority)}  #${item.number}  ${chalk.bold(item.title)}`,
    );
    lines.push(`  summary : ${item.summary}`);
    lines.push(`  labels  : ${item.suggestedLabels.join(", ") || "(none)"}`);
    lines.push(`  why     : ${item.rationale}`);
    lines.push(`  next    : ${item.nextActions.join("; ")}`);
    lines.push("");
  }

  lines.push(chalk.dim(`notes: ${report.overallNotes}`));
  return lines.join("\n");
}

export function formatPullRequestReport(
  report: PullRequestReviewReport,
  format: OutputFormat,
): string {
  if (format === "json") {
    return JSON.stringify(report, null, 2);
  }

  const { result } = report;
  const lines: string[] = [];
  lines.push(chalk.bold(`PR review · ${report.repository}#${result.number}`));
  lines.push(
    `mode=${report.mode}  model=${report.model}  risk=${result.riskLevel}  at=${report.generatedAt}`,
  );
  lines.push("");
  lines.push(chalk.bold(result.title));
  lines.push(result.summary);
  lines.push("");
  lines.push(chalk.green("strengths"));
  for (const item of result.strengths) lines.push(`  - ${item}`);
  lines.push(chalk.yellow("concerns"));
  for (const item of result.concerns) lines.push(`  - ${item}`);
  lines.push(chalk.cyan("test gaps"));
  for (const item of result.testGaps) lines.push(`  - ${item}`);
  lines.push(chalk.magenta("reviewer focus"));
  for (const item of result.suggestedReviewersFocus) lines.push(`  - ${item}`);
  lines.push("");
  lines.push(`recommendation: ${result.mergeRecommendation}`);
  return lines.join("\n");
}

function priorityColor(priority: string): string {
  switch (priority) {
    case "P0":
      return chalk.bgRed.white.bold(` ${priority} `);
    case "P1":
      return chalk.bgYellow.black.bold(` ${priority} `);
    case "P2":
      return chalk.bgBlue.white.bold(` ${priority} `);
    default:
      return chalk.bgGray.white.bold(` ${priority} `);
  }
}
