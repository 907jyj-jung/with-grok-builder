import { describe, expect, it } from "vitest";
import {
  ApprovalError,
  applyApproval,
  applyRejection,
  assertCanGenerate,
  parseApprovalRequest,
} from "../src/core/approval.js";
import { buildMockRecommendation } from "../src/core/grok/mock-recommend.js";
import type { StudioSession } from "../src/core/types.js";

function baseSession(): StudioSession {
  const recommendation = buildMockRecommendation({
    transcript: "csv slack notion monday summary",
    fileNames: ["sales.csv"],
  });
  return {
    id: "sess-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    mock: true,
    status: "recommended",
    files: [],
    recommendation,
    transcript: {
      text: "csv slack notion monday summary",
      provider: "mock",
      source: "text",
    },
  };
}

describe("approval gate", () => {
  it("parses explicit approval payloads", () => {
    const parsed = parseApprovalRequest({
      candidateId: "bot-ops-summarizer",
      acceptedToolIds: ["fs.read"],
      explicitApproval: true,
    });
    expect(parsed.explicitApproval).toBe(true);
  });

  it("rejects approval without explicitApproval=true", () => {
    expect(() =>
      parseApprovalRequest({
        candidateId: "bot-ops-summarizer",
        acceptedToolIds: ["fs.read"],
        explicitApproval: false,
      }),
    ).toThrow();
  });

  it("blocks generate before approval", () => {
    expect(() => assertCanGenerate(baseSession())).toThrow(ApprovalError);
  });

  it("allows generate only after valid approval", () => {
    const session = baseSession();
    const candidate = session.recommendation!.candidates[0]!;
    const approved = applyApproval(session, {
      candidateId: candidate.id,
      acceptedToolIds: candidate.requiredTools.map((tool) => tool.id),
      explicitApproval: true,
    });
    const gate = assertCanGenerate(approved);
    expect(gate.candidate.id).toBe(candidate.id);
    expect(approved.status).toBe("approved");
  });

  it("rejects unknown tool ids", () => {
    const session = baseSession();
    const candidate = session.recommendation!.candidates[0]!;
    expect(() =>
      applyApproval(session, {
        candidateId: candidate.id,
        acceptedToolIds: ["fs.read", "shell.rm-rf"],
        explicitApproval: true,
      }),
    ).toThrow(/not in candidate scope/);
  });

  it("marks revision_requested when feedback is provided", () => {
    const next = applyRejection(baseSession(), "no network tools");
    expect(next.status).toBe("revision_requested");
    expect(next.revisionFeedback).toBe("no network tools");
    expect(next.approval).toBeUndefined();
  });
});
