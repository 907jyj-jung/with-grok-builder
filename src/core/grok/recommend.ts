import OpenAI from "openai";
import type { AppConfig } from "../../config.js";
import {
  recommendationPayloadSchema,
  type RecommendationPayload,
  type UploadedFileMeta,
} from "../types.js";
import { buildMockRecommendation } from "./mock-recommend.js";
import { buildRecommendPrompt } from "./prompts.js";

export async function recommendBots(input: {
  config: AppConfig;
  transcript: string;
  files: UploadedFileMeta[];
  revisionFeedback?: string;
}): Promise<RecommendationPayload> {
  if (input.config.mock || !input.config.xaiApiKey) {
    return buildMockRecommendation({
      transcript: input.transcript,
      fileNames: input.files.map((file) => file.originalName),
      ...(input.revisionFeedback
        ? { revisionFeedback: input.revisionFeedback }
        : {}),
    });
  }

  const client = new OpenAI({
    apiKey: input.config.xaiApiKey,
    baseURL: input.config.xaiBaseUrl,
  });

  const prompt = buildRecommendPrompt({
    transcript: input.transcript,
    files: input.files.map((file) => ({
      name: file.originalName,
      excerpt: file.extractedText.slice(0, 4000),
    })),
    ...(input.revisionFeedback
      ? { revisionFeedback: input.revisionFeedback }
      : {}),
  });

  const completion = await client.chat.completions.create({
    model: input.config.xaiModel,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are Grok helping design safe local automation bots. Reply with valid JSON only.",
      },
      { role: "user", content: prompt },
    ],
  });

  const text = completion.choices[0]?.message?.content;
  if (!text) throw new Error("Grok returned an empty recommendation.");
  return recommendationPayloadSchema.parse(extractJson(text));
}

export function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) return JSON.parse(fenced[1].trim());
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Failed to parse JSON from Grok response.");
  }
}
