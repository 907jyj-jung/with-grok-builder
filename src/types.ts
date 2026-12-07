export type Priority = "P0" | "P1" | "P2" | "P3";

export interface RepoRef {
  owner: string;
  repo: string;
}

export interface IssueSummary {
  number: number;
  title: string;
  state: string;
  author: string;
  labels: string[];
  createdAt: string;
  updatedAt: string;
  body: string;
  comments: number;
  url: string;
}

export interface PullRequestSummary {
  number: number;
  title: string;
  state: string;
  author: string;
  draft: boolean;
  createdAt: string;
  updatedAt: string;
  body: string;
  base: string;
  head: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  labels: string[];
  url: string;
  files: PullRequestFile[];
}

export interface PullRequestFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  patch?: string;
}

export interface IssueTriageResult {
  number: number;
  title: string;
  summary: string;
  priority: Priority;
  suggestedLabels: string[];
  rationale: string;
  nextActions: string[];
}

export interface IssueTriageReport {
  repository: string;
  generatedAt: string;
  mode: "live" | "mock" | "dry-run";
  model: string;
  issuesAnalyzed: number;
  results: IssueTriageResult[];
  overallNotes: string;
}

export interface PullRequestReviewResult {
  number: number;
  title: string;
  summary: string;
  riskLevel: "low" | "medium" | "high";
  strengths: string[];
  concerns: string[];
  testGaps: string[];
  suggestedReviewersFocus: string[];
  mergeRecommendation: string;
}

export interface PullRequestReviewReport {
  repository: string;
  generatedAt: string;
  mode: "live" | "mock" | "dry-run";
  model: string;
  result: PullRequestReviewResult;
}

export interface AppConfig {
  xaiApiKey?: string;
  xaiBaseUrl: string;
  xaiModel: string;
  githubToken?: string;
  mock: boolean;
  dryRun: boolean;
}
