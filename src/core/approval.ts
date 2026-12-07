import {
  approvalRequestSchema,
  type ApprovalRecord,
  type ApprovalRequest,
  type BotCandidate,
  type RecommendationPayload,
  type StudioSession,
} from "./types.js";

export class ApprovalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApprovalError";
  }
}

/**
 * Human-in-the-loop gate: generation is forbidden until explicitApproval=true
 * and the selected candidate + tool scope are validated against recommendations.
 */
export function assertCanGenerate(session: StudioSession): {
  candidate: BotCandidate;
  approval: ApprovalRecord;
} {
  if (session.status !== "approved" || !session.approval) {
    throw new ApprovalError(
      "Generation is blocked until the user explicitly approves a recommended bot.",
    );
  }
  if (!session.recommendation) {
    throw new ApprovalError("No recommendation is attached to this session.");
  }

  const candidate = session.recommendation.candidates.find(
    (item) => item.id === session.approval?.candidateId,
  );
  if (!candidate) {
    throw new ApprovalError("Approved candidate is not part of the recommendation set.");
  }

  validateAcceptedTools(candidate, session.approval.acceptedToolIds);
  return { candidate, approval: session.approval };
}

export function parseApprovalRequest(raw: unknown): ApprovalRequest {
  return approvalRequestSchema.parse(raw);
}

export function applyApproval(
  session: StudioSession,
  request: ApprovalRequest,
): StudioSession {
  if (request.explicitApproval !== true) {
    throw new ApprovalError("explicitApproval must be true to proceed.");
  }
  if (!session.recommendation) {
    throw new ApprovalError("Run recommend before approve.");
  }

  const candidate = findCandidate(session.recommendation, request.candidateId);
  validateAcceptedTools(candidate, request.acceptedToolIds);

  const approval: ApprovalRecord = {
    candidateId: request.candidateId,
    acceptedToolIds: [...request.acceptedToolIds],
    approvedAt: new Date().toISOString(),
    ...(request.notes ? { notes: request.notes } : {}),
  };

  return {
    ...session,
    status: "approved",
    approval,
    updatedAt: new Date().toISOString(),
  };
}

export function applyRejection(
  session: StudioSession,
  feedback?: string,
): StudioSession {
  const { approval: _approval, revisionFeedback: _revisionFeedback, ...rest } =
    session;
  return {
    ...rest,
    status: feedback ? "revision_requested" : "rejected",
    ...(feedback ? { revisionFeedback: feedback } : {}),
    updatedAt: new Date().toISOString(),
  };
}

function findCandidate(
  recommendation: RecommendationPayload,
  candidateId: string,
): BotCandidate {
  const candidate = recommendation.candidates.find((item) => item.id === candidateId);
  if (!candidate) {
    throw new ApprovalError(`Unknown candidateId: ${candidateId}`);
  }
  return candidate;
}

function validateAcceptedTools(
  candidate: BotCandidate,
  acceptedToolIds: string[],
): void {
  const allowed = new Set(candidate.requiredTools.map((tool) => tool.id));
  const unknown = acceptedToolIds.filter((id) => !allowed.has(id));
  if (unknown.length > 0) {
    throw new ApprovalError(
      `Accepted tools not in candidate scope: ${unknown.join(", ")}`,
    );
  }
  if (acceptedToolIds.length === 0) {
    throw new ApprovalError("At least one tool permission must be accepted.");
  }
}
