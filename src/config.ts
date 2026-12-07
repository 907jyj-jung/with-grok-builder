export interface AppConfig {
  port: number;
  host: string;
  xaiApiKey?: string;
  xaiBaseUrl: string;
  xaiModel: string;
  xaiSttModel: string;
  mock: boolean;
  outputRoot: string;
  uploadRoot: string;
}

export function loadConfig(overrides: { mock?: boolean } = {}): AppConfig {
  const envMock = process.env.GROK_BOT_STUDIO_MOCK === "1";
  const xaiApiKey = process.env.XAI_API_KEY;

  return {
    port: Number(process.env.PORT || 8787),
    host: process.env.HOST || "127.0.0.1",
    ...(xaiApiKey ? { xaiApiKey } : {}),
    xaiBaseUrl: process.env.XAI_BASE_URL || "https://api.x.ai/v1",
    xaiModel: process.env.XAI_MODEL || "grok-2-latest",
    xaiSttModel: process.env.XAI_STT_MODEL || "grok-voice-transcribe-2.0",
    mock: Boolean(overrides.mock) || envMock || !xaiApiKey,
    outputRoot: process.env.OUTPUT_ROOT || "output",
    uploadRoot: process.env.UPLOAD_ROOT || "uploads",
  };
}
