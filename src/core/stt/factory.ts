import type { AppConfig } from "../../config.js";
import { MockSttProvider } from "./mock.js";
import type { SttProvider } from "./types.js";
import { XaiSttProvider } from "./xai.js";

export function createSttProvider(config: AppConfig): SttProvider {
  if (config.mock || !config.xaiApiKey) {
    return new MockSttProvider();
  }
  return new XaiSttProvider({
    apiKey: config.xaiApiKey,
    baseUrl: config.xaiBaseUrl,
    model: config.xaiSttModel,
  });
}
