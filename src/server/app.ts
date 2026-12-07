import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AppConfig } from "../config.js";
import { createApiRouter } from "./routes/api.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(config: AppConfig) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));

  const publicDir = path.resolve(__dirname, "../../public");
  app.use(express.static(publicDir));
  app.use("/api", createApiRouter(config));

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      mockDefault: config.mock,
      model: config.xaiModel,
      sttModel: config.xaiSttModel,
    });
  });

  return app;
}
