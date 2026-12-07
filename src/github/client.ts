import { Octokit } from "@octokit/rest";
import type {
  IssueSummary,
  PullRequestFile,
  PullRequestSummary,
  RepoRef,
} from "../types.js";
import { getMockIssues, getMockPullRequest } from "../mock/fixtures.js";

export interface GitHubClientOptions {
  token?: string;
  mock?: boolean;
}

export class GitHubClient {
  private readonly octokit: Octokit;
  private readonly mock: boolean;

  constructor(options: GitHubClientOptions = {}) {
    this.mock = Boolean(options.mock);
    this.octokit = new Octokit({
      auth: options.token,
      userAgent: "with-grok-builder/1.0.0",
    });
  }

  async listOpenIssues(
    ref: RepoRef,
    limit = 10,
  ): Promise<IssueSummary[]> {
    if (this.mock) {
      return getMockIssues(ref).slice(0, limit);
    }

    const { data } = await this.octokit.issues.listForRepo({
      owner: ref.owner,
      repo: ref.repo,
      state: "open",
      per_page: Math.min(Math.max(limit, 1), 50),
      sort: "updated",
      direction: "desc",
    });

    return data
      .filter((item) => !item.pull_request)
      .slice(0, limit)
      .map((item) => ({
        number: item.number,
        title: item.title,
        state: item.state,
        author: item.user?.login ?? "unknown",
        labels: (item.labels ?? [])
          .map((label) => (typeof label === "string" ? label : label.name ?? ""))
          .filter(Boolean),
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        body: item.body ?? "",
        comments: item.comments,
        url: item.html_url,
      }));
  }

  async getPullRequest(
    ref: RepoRef,
    number: number,
  ): Promise<PullRequestSummary> {
    if (this.mock) {
      return getMockPullRequest(ref, number);
    }

    const [{ data: pr }, { data: files }] = await Promise.all([
      this.octokit.pulls.get({
        owner: ref.owner,
        repo: ref.repo,
        pull_number: number,
      }),
      this.octokit.pulls.listFiles({
        owner: ref.owner,
        repo: ref.repo,
        pull_number: number,
        per_page: 100,
      }),
    ]);

    const mappedFiles: PullRequestFile[] = files.map((file) => ({
      filename: file.filename,
      status: file.status,
      additions: file.additions,
      deletions: file.deletions,
      ...(file.patch ? { patch: truncate(file.patch, 4000) } : {}),
    }));

    return {
      number: pr.number,
      title: pr.title,
      state: pr.state,
      author: pr.user?.login ?? "unknown",
      draft: Boolean(pr.draft),
      createdAt: pr.created_at,
      updatedAt: pr.updated_at,
      body: pr.body ?? "",
      base: pr.base.ref,
      head: pr.head.ref,
      additions: pr.additions,
      deletions: pr.deletions,
      changedFiles: pr.changed_files,
      labels: (pr.labels ?? [])
        .map((label) => label.name ?? "")
        .filter(Boolean),
      url: pr.html_url,
      files: mappedFiles,
    };
  }
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max)}\n… [truncated]`;
}
