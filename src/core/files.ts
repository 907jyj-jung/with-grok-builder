import { randomUUID } from "node:crypto";
import type { UploadedFileMeta } from "./types.js";

const TEXTISH = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/javascript",
  "application/typescript",
  "application/xml",
  "text/html",
]);

export function extractTextFromUpload(input: {
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}): UploadedFileMeta {
  const mime = input.mimeType || guessMime(input.originalName);
  let extractedText: string;

  if (
    TEXTISH.has(mime) ||
    /\.(txt|md|csv|json|ts|tsx|js|jsx|py|yml|yaml|toml|xml|html|css|sql)$/i.test(
      input.originalName,
    )
  ) {
    extractedText = truncate(input.buffer.toString("utf8"), 20_000);
  } else if (mime.startsWith("text/")) {
    extractedText = truncate(input.buffer.toString("utf8"), 20_000);
  } else {
    extractedText = `[binary file omitted: ${input.originalName} (${mime}, ${input.buffer.byteLength} bytes)]`;
  }

  return {
    id: randomUUID(),
    originalName: input.originalName,
    mimeType: mime,
    size: input.buffer.byteLength,
    extractedText,
  };
}

function guessMime(name: string): string {
  if (name.endsWith(".csv")) return "text/csv";
  if (name.endsWith(".json")) return "application/json";
  if (name.endsWith(".md")) return "text/markdown";
  if (name.endsWith(".ts") || name.endsWith(".tsx")) return "text/plain";
  return "application/octet-stream";
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max)}\n… [truncated]`;
}
