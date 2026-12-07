import type { RepoRef } from "../types.js";

/**
 * Accepts "owner/repo" or a GitHub URL and returns a RepoRef.
 */
export function parseRepo(input: string): RepoRef {
  const trimmed = input.trim();

  const urlMatch = trimmed.match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/#?]+)(?:\/|$)/i,
  );
  if (urlMatch?.[1] && urlMatch[2]) {
    return {
      owner: urlMatch[1],
      repo: urlMatch[2].replace(/\.git$/i, ""),
    };
  }

  const slashMatch = trimmed.match(/^([^/\s]+)\/([^/\s]+)$/);
  if (slashMatch?.[1] && slashMatch[2]) {
    return {
      owner: slashMatch[1],
      repo: slashMatch[2].replace(/\.git$/i, ""),
    };
  }

  throw new Error(
    `Invalid repository "${input}". Use "owner/repo" or a github.com URL.`,
  );
}
