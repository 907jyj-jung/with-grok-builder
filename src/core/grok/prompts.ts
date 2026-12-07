export function buildRecommendPrompt(input: {
  transcript: string;
  files: Array<{ name: string; excerpt: string }>;
  revisionFeedback?: string;
}): string {
  return [
    "You design local Grok Bots that run on a user's computer and perform real work with explicit tool permissions.",
    "Given a voice transcript and optional file excerpts, recommend 1-3 candidate bots.",
    "Each candidate must include: id, name, role, summary, responsibilities, requiredTools (id/label/description/risk), risks, expectedBenefits, systemPromptOutline.",
    "Prefer least-privilege tools. Never recommend silent auto-posting to external systems without an approval step.",
    "Respond with JSON only matching:",
    JSON.stringify(
      {
        userGoal: "string",
        recurringWork: ["string"],
        contextNotes: "string",
        candidates: [
          {
            id: "bot-id",
            name: "string",
            role: "string",
            summary: "string",
            responsibilities: ["string"],
            requiredTools: [
              {
                id: "tool.id",
                label: "string",
                description: "string",
                risk: "low|medium|high",
              },
            ],
            risks: ["string"],
            expectedBenefits: ["string"],
            systemPromptOutline: "string",
          },
        ],
      },
      null,
      2,
    ),
    input.revisionFeedback
      ? `User requested revisions: ${input.revisionFeedback}`
      : "No revision feedback yet.",
    `Transcript:\n${input.transcript}`,
    `Files:\n${JSON.stringify(input.files, null, 2)}`,
  ].join("\n\n");
}
