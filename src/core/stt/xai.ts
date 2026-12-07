import type { SttProvider, SttRequest, SttResult } from "./types.js";

export interface XaiSttOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  fetchImpl?: typeof fetch;
}

/**
 * xAI Speech-to-Text adapter (POST /v1/stt, multipart).
 * @see https://docs.x.ai — Voice API / Speech to Text
 */
export class XaiSttProvider implements SttProvider {
  readonly id = "xai" as const;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: XaiSttOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.model = options.model;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async transcribe(request: SttRequest): Promise<SttResult> {
    const form = new FormData();
    form.append("model", this.model);
    if (request.language) form.append("language", request.language);
    form.append("format", "true");
    const bytes = Uint8Array.from(request.buffer);
    const blob = new Blob([bytes], {
      type: request.mimeType || "application/octet-stream",
    });
    form.append("file", blob, request.filename);

    const response = await this.fetchImpl(`${this.baseUrl}/stt`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: form,
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`xAI STT failed (${response.status}): ${body.slice(0, 400)}`);
    }

    const json = (await response.json()) as {
      text?: string;
      language?: string;
      duration?: number;
    };

    if (!json.text?.trim()) {
      throw new Error("xAI STT returned an empty transcript.");
    }

    return {
      text: json.text.trim(),
      provider: "xai",
      ...(json.language ? { language: json.language } : {}),
      ...(typeof json.duration === "number"
        ? { durationSec: json.duration }
        : {}),
    };
  }
}
