import { z } from "zod";

export const toolPermissionSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  risk: z.enum(["low", "medium", "high"]),
});

export const botCandidateSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  summary: z.string(),
  responsibilities: z.array(z.string()).min(1),
  requiredTools: z.array(toolPermissionSchema).min(1),
  risks: z.array(z.string()).min(1),
  expectedBenefits: z.array(z.string()).min(1),
  systemPromptOutline: z.string(),
});

export const recommendationPayloadSchema = z.object({
  userGoal: z.string(),
  recurringWork: z.array(z.string()),
  contextNotes: z.string(),
  candidates: z.array(botCandidateSchema).min(1).max(3),
});

export const approvalRequestSchema = z.object({
  candidateId: z.string().min(1),
  acceptedToolIds: z.array(z.string()).min(1),
  explicitApproval: z.literal(true),
  notes: z.string().optional(),
});

export type ToolPermission = z.infer<typeof toolPermissionSchema>;
export type BotCandidate = z.infer<typeof botCandidateSchema>;
export type RecommendationPayload = z.infer<typeof recommendationPayloadSchema>;
export type ApprovalRequest = z.infer<typeof approvalRequestSchema>;

export type SessionStatus =
  | "collecting"
  | "recommended"
  | "revision_requested"
  | "approved"
  | "generated"
  | "rejected";

export interface UploadedFileMeta {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  extractedText: string;
}

export interface TranscriptRecord {
  text: string;
  provider: "xai" | "mock";
  language?: string;
  durationSec?: number;
  source: "microphone" | "upload" | "text";
}

export interface ApprovalRecord {
  candidateId: string;
  acceptedToolIds: string[];
  approvedAt: string;
  notes?: string;
}

export interface StudioSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  mock: boolean;
  status: SessionStatus;
  transcript?: TranscriptRecord;
  files: UploadedFileMeta[];
  recommendation?: RecommendationPayload;
  approval?: ApprovalRecord;
  revisionFeedback?: string;
  outputDir?: string;
}

export interface GeneratedArtifact {
  relativePath: string;
  description: string;
}

export interface GenerateResult {
  outputDir: string;
  artifacts: GeneratedArtifact[];
  botName: string;
}
