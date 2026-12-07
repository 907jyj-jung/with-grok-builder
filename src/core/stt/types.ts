export interface SttRequest {
  buffer: Buffer;
  filename: string;
  mimeType?: string;
  language?: string;
}

export interface SttResult {
  text: string;
  provider: "xai" | "mock";
  language?: string;
  durationSec?: number;
}

export interface SttProvider {
  readonly id: "xai" | "mock";
  transcribe(request: SttRequest): Promise<SttResult>;
}
