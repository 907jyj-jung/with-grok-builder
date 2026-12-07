import type { RecommendationPayload } from "../types.js";

export function buildMockRecommendation(input: {
  transcript: string;
  fileNames: string[];
  revisionFeedback?: string;
}): RecommendationPayload {
  const mentionsGithub = /github|issue|pr|pull request/i.test(input.transcript);
  const mentionsSheets =
    /csv|sheet|slack|notion|sales/i.test(input.transcript) ||
    input.fileNames.some((name) => /\.csv$/i.test(name));

  const feedbackNote = input.revisionFeedback
    ? ` Revised after user feedback: ${input.revisionFeedback}`
    : "";

  if (mentionsGithub && !mentionsSheets) {
    return {
      userGoal: "Automate GitHub issue triage and PR review drafting locally.",
      recurringWork: [
        "Scan newly opened issues",
        "Draft PR review notes",
        "Propose labels and priorities",
      ],
      contextNotes: `Derived from voice transcript and ${input.fileNames.length} upload(s).${feedbackNote}`,
      candidates: [
        {
          id: "bot-github-triage",
          name: "Repo Triage Mate",
          role: "Local GitHub hygiene agent",
          summary:
            "Reads issue/PR context you provide and drafts triage notes without posting until you approve.",
          responsibilities: [
            "Summarize issues and suggest priorities",
            "Draft PR review checklists",
            "Propose labels",
          ],
          requiredTools: [
            {
              id: "fs.read",
              label: "Read local files",
              description: "Read exported issue dumps or diff files you drop into a folder.",
              risk: "low",
            },
            {
              id: "shell.git-status",
              label: "Git status (read-only)",
              description: "Inspect local git status and branch names.",
              risk: "low",
            },
            {
              id: "network.github.read",
              label: "GitHub read API",
              description: "Fetch public issue/PR metadata when a token is configured.",
              risk: "medium",
            },
          ],
          risks: [
            "Could over-prioritize noisy issues",
            "GitHub read token expands data access beyond local files",
          ],
          expectedBenefits: [
            "Faster weekly triage",
            "Consistent review notes",
            "Human stays in control of posts",
          ],
          systemPromptOutline:
            "You are a local maintainer assistant. Draft only. Never mutate GitHub state without an explicit user confirmation tool call.",
        },
        {
          id: "bot-release-scribe",
          name: "Release Notes Scribe",
          role: "Changelog drafting agent",
          summary: "Turns merged PR titles and voice notes into release-ready drafts.",
          responsibilities: [
            "Cluster changes by theme",
            "Draft release notes",
            "Flag breaking changes",
          ],
          requiredTools: [
            {
              id: "fs.read",
              label: "Read local files",
              description: "Read CHANGELOG drafts and PR export files.",
              risk: "low",
            },
            {
              id: "fs.write.drafts",
              label: "Write draft files",
              description: "Write markdown drafts under ./drafts only.",
              risk: "medium",
            },
          ],
          risks: ["May misclassify breaking changes without tests"],
          expectedBenefits: ["Shorter release prep", "Reusable note structure"],
          systemPromptOutline:
            "Produce release note drafts from provided materials. Prefer caution on breaking-change claims.",
        },
      ],
    };
  }

  return {
    userGoal:
      "Automate Monday CSV → summary workflow while keeping publish actions under human approval.",
    recurringWork: [
      "Import weekly CSV exports",
      "Draft Slack/Notion summaries",
      "Spot anomalies in sales numbers",
    ],
    contextNotes: `Derived from voice transcript and files: ${input.fileNames.join(", ") || "(none)"}.${feedbackNote}`,
    candidates: [
      {
        id: "bot-ops-summarizer",
        name: "Monday Ops Summarizer",
        role: "Local reporting agent",
        summary:
          "Reads CSV exports, drafts Slack/Notion-ready summaries, and waits for your publish approval.",
        responsibilities: [
          "Parse CSV metrics",
          "Draft concise team summaries",
          "Highlight anomalies",
        ],
        requiredTools: [
          {
            id: "fs.read",
            label: "Read local files",
            description: "Read CSV/exports from a watched inbox folder.",
            risk: "low",
          },
          {
            id: "fs.write.drafts",
            label: "Write draft files",
            description: "Write markdown/json drafts under ./drafts.",
            risk: "medium",
          },
          {
            id: "clipboard.write",
            label: "Copy draft to clipboard",
            description: "Copy the approved draft text for manual paste.",
            risk: "low",
          },
        ],
        risks: [
          "Misread CSV schemas could invent metrics",
          "Draft folder writes can overwrite previous drafts if naming collides",
        ],
        expectedBenefits: [
          "Minutes instead of hours on Mondays",
          "Consistent summary format",
          "No auto-posting to Slack/Notion",
        ],
        systemPromptOutline:
          "You are a local ops assistant. Never send messages to external chat tools. Produce drafts only and ask for confirmation before any side effect beyond draft files/clipboard.",
      },
      {
        id: "bot-anomaly-watcher",
        name: "CSV Anomaly Watcher",
        role: "Data QA agent",
        summary: "Focuses on detecting outliers and schema drift before you share numbers.",
        responsibilities: [
          "Validate CSV columns",
          "Flag outliers",
          "Produce a QA checklist",
        ],
        requiredTools: [
          {
            id: "fs.read",
            label: "Read local files",
            description: "Read CSV inputs.",
            risk: "low",
          },
          {
            id: "fs.write.drafts",
            label: "Write draft files",
            description: "Write anomaly reports under ./drafts.",
            risk: "medium",
          },
        ],
        risks: ["Statistical false positives without business context"],
        expectedBenefits: ["Catch bad exports early", "Reduce embarrassing report mistakes"],
        systemPromptOutline:
          "Prioritize data validation and anomaly explanations. Do not fabricate missing values.",
      },
      {
        id: "bot-meeting-captain",
        name: "Meeting Follow-up Captain",
        role: "Action-item agent",
        summary: "Turns voice notes + attached docs into owner-assigned follow-ups.",
        responsibilities: [
          "Extract action items",
          "Map owners/dates when present",
          "Draft reminder messages",
        ],
        requiredTools: [
          {
            id: "fs.read",
            label: "Read local files",
            description: "Read meeting notes and attachments.",
            risk: "low",
          },
          {
            id: "fs.write.drafts",
            label: "Write draft files",
            description: "Write follow-up drafts under ./drafts.",
            risk: "medium",
          },
        ],
        risks: ["May invent owners if transcript is ambiguous"],
        expectedBenefits: ["Clearer follow-ups", "Less dropped action items"],
        systemPromptOutline:
          "Extract only action items supported by the transcript/files. Mark unknowns explicitly.",
      },
    ],
  };
}
