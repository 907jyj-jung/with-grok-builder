import OpenAI from "openai";
import { z } from "zod";
import type {
  IssueSummary,
  IssueTriageReport,
  IssueTriageResult,
  PullRequestReviewReport,
  PullRequestReviewResult,
  PullRequestSummary,
  RepoRef,
} from "../types.js";
import {
  buildMockIssueReport,
  buildMockPrReport,
} from "../mock/fixtures.js";
import {
  buildIssueTriagePrompt,
  buildPullRequestReviewPrompt,
} from "./prompts.js";

const prioritySchema = z.enum(["P0", "P1", "P2", "P3"]);

const issueResultSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  summary: z.string(),
  priority: prioritySchema,
  suggestedLabels: z.array(z.string()),
  rationale: z.string(),
  nextActions: z.array(z.string()),
});

const issueResponseSchema = z.object({
  results: z.array(issueResultSchema),
  overallNotes: z.string(),
});

const prResponseSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  summary: z.string(),
  riskLevel: z.enum(["low", "medium", "high"]),
  strengths: z.array(z.string()),
  concerns: z.array(z.string()),
  testGaps: z.array(z.string()),
  suggestedReviewersFocus: z.array(z.string()),
  mergeRecommendation: z.string(),
});

export interface GrokClientOptions {
  apiKey?: string;
  baseUrl: string;
  model: string;
  mock?: boolean;
  dryRun?: boolean;
}

export class GrokClient {
  private readonly client: OpenAI | null;
  private readonly model: string;
  private readonly mock: boolean;
  private readonly dryRun: boolean;

  constructor(options: GrokClientOptions) {
    this.model = options.model;
    this.mock = Boolean(options.mock);
    this.dryRun = Boolean(options.dryRun);
    this.client =
      options.apiKey && !this.mock && !this.dryRun
        ? new OpenAI({
            apiKey: options.apiKey,
            baseURL: options.baseUrl,
          })
        : null;
  }

  async triageIssues(
    ref: RepoRef,
    issues: IssueSummary[],
  ): Promise<IssueTriageReport> {
    if (this.mock) {
      return buildMockIssueReport(ref, this.model);
    }

    if (this.dryRun || !this.client) {
      return buildDryRunIssueReport(ref, issues, this.model);
    }

    const content = await this.complete(
      buildIssueTriagePrompt(`${ref.owner}/${ref.repo}`, issues),
    );
    const parsed = issueResponseSchema.parse(extractJson(content));

    return {
      repository: `${ref.owner}/${ref.repo}`,
      generatedAt: new Date().toISOString(),
      mode: "live",
      model: this.model,
      issuesAnalyzed: issues.length,
      results: parsed.results,
      overallNotes: parsed.overallNotes,
    };
  }

  async reviewPullRequest(
    ref: RepoRef,
    pr: PullRequestSummary,
  ): Promise<PullRequestReviewReport> {
    if (this.mock) {
      return buildMockPrReport(ref, pr.number, this.model);
    }

    if (this.dryRun || !this.client) {
      return buildDryRunPrReport(ref, pr, this.model);
    }

    const content = await this.complete(
      buildPullRequestReviewPrompt(`${ref.owner}/${ref.repo}`, pr),
    );
    const parsed = prResponseSchema.parse(extractJson(content));

    return {
      repository: `${ref.owner}/${ref.repo}`,
      generatedAt: new Date().toISOString(),
      mode: "live",
      model: this.model,
      result: parsed,
    };
  }

  private async complete(prompt: string): Promise<string> {
    if (!this.client) {
      throw new Error("Grok client is not configured for live requests.");
    }

    const response = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are Grok assisting open-source maintainers. Always reply with valid JSON only.",
        },
        { role: "user", content: prompt },
      ],
    });

    const text = response.choices[0]?.message?.content;
    if (!text) {
      throw new Error("Grok returned an empty completion.");
    }
    return text;
  }
}

export function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Failed to parse JSON from Grok response.");
  }
}

function buildDryRunIssueReport(
  ref: RepoRef,
  issues: IssueSummary[],
  model: string,
): IssueTriageReport {
  const results: IssueTriageResult[] = issues.map((issue, index) => ({
    number: issue.number,
    title: issue.title,
    summary: `Dry-run placeholder summary for #${issue.number}: ${issue.title}`,
    priority: (["P0", "P1", "P2", "P3"] as const)[Math.min(index, 3)]!,
    suggestedLabels:
      issue.labels.length > 0 ? issue.labels : ["needs-triage"],
    rationale:
      "Generated without calling xAI. Use live mode with XAI_API_KEY for real Grok analysis.",
    nextActions: [
      "Inspect the issue thread",
      "Confirm severity with maintainers",
    ],
  }));

  return {
    repository: `${ref.owner}/${ref.repo}`,
    generatedAt: new Date().toISOString(),
    mode: "dry-run",
    model,
    issuesAnalyzed: issues.length,
    results,
    overallNotes:
      "Dry-run mode skipped the Grok API and returned structural placeholders for demo/CI.",
  };
}

function buildDryRunPrReport(
  ref: RepoRef,
  pr: PullRequestSummary,
  model: string,
): PullRequestReviewReport {
  const result: PullRequestReviewResult = {
    number: pr.number,
    title: pr.title,
    summary: `Dry-run review placeholder for PR #${pr.number} (${pr.changedFiles} files, +${pr.additions}/-${pr.deletions}).`,
    riskLevel: pr.changedFiles > 20 || pr.additions + pr.deletions > 500
      ? "high"
      : pr.changedFiles > 8
        ? "medium"
        : "low",
    strengths: ["Diff metadata available for review scaffolding"],
    concerns: ["No live Grok analysis was performed"],
    testGaps: ["Run with XAI_API_KEY for model-backed findings"],
    suggestedReviewersFocus: pr.files.slice(0, 3).map((file) => file.filename),
    mergeRecommendation:
      "Dry-run only — do not use this recommendation for merge decisions.",
  };

  return {
    repository: `${ref.owner}/${ref.repo}`,
    generatedAt: new Date().toISOString(),
    mode: "dry-run",
    model,
    result,
  };
}
