import { Router } from "express";
import multer from "multer";
import type { AppConfig } from "../../config.js";
import {
  applyApproval,
  applyRejection,
  assertCanGenerate,
  ApprovalError,
  parseApprovalRequest,
} from "../../core/approval.js";
import { extractTextFromUpload } from "../../core/files.js";
import { generateBotScaffold } from "../../core/generate.js";
import { recommendBots } from "../../core/grok/recommend.js";
import { createSttProvider } from "../../core/stt/factory.js";
import type { StudioSession } from "../../core/types.js";
import { sessionStore } from "../../session/store.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 8 },
});

export function createApiRouter(config: AppConfig): Router {
  const router = Router();

  router.post("/sessions", (req, res) => {
    const mock =
      req.body?.mock === true ||
      req.query.mock === "1" ||
      config.mock;
    const session = sessionStore.create(Boolean(mock));
    res.status(201).json({ session });
  });

  router.get("/sessions/:id", (req, res) => {
    try {
      res.json({ session: publicSession(sessionStore.get(paramId(req))) });
    } catch (error) {
      res.status(404).json({ error: errorMessage(error) });
    }
  });

  router.post(
    "/sessions/:id/transcript",
    upload.single("audio"),
    async (req, res) => {
      try {
        const session = clearApproval(sessionStore.get(paramId(req)));
        const textBody =
          typeof req.body?.text === "string" ? req.body.text.trim() : "";

        if (textBody) {
          const saved = sessionStore.save({
            ...session,
            status: "collecting",
            transcript: {
              text: textBody,
              provider: session.mock ? "mock" : "xai",
              source: "text",
            },
          });
          res.json({ session: publicSession(saved) });
          return;
        }

        if (!req.file) {
          res.status(400).json({ error: "Provide audio file or text." });
          return;
        }

        const stt = createSttProvider({ ...config, mock: session.mock });
        const result = await stt.transcribe({
          buffer: req.file.buffer,
          filename: req.file.originalname || "recording.webm",
          mimeType: req.file.mimetype,
        });

        const source =
          req.body?.source === "microphone" ? "microphone" : "upload";

        const saved = sessionStore.save({
          ...session,
          status: "collecting",
          transcript: {
            text: result.text,
            provider: result.provider,
            source,
            ...(result.language ? { language: result.language } : {}),
            ...(result.durationSec !== undefined
              ? { durationSec: result.durationSec }
              : {}),
          },
        });
        res.json({ session: publicSession(saved) });
      } catch (error) {
        res.status(400).json({ error: errorMessage(error) });
      }
    },
  );

  router.post(
    "/sessions/:id/files",
    upload.array("files", 8),
    (req, res) => {
      try {
        const session = clearApproval(sessionStore.get(paramId(req)));
        const files = (req.files as Express.Multer.File[] | undefined) ?? [];
        if (files.length === 0) {
          res.status(400).json({ error: "No files uploaded." });
          return;
        }

        const extracted = files.map((file) =>
          extractTextFromUpload({
            originalName: file.originalname,
            mimeType: file.mimetype,
            buffer: file.buffer,
          }),
        );

        const saved = sessionStore.save({
          ...session,
          files: [...session.files, ...extracted],
          status: "collecting",
        });
        res.json({ session: publicSession(saved) });
      } catch (error) {
        res.status(400).json({ error: errorMessage(error) });
      }
    },
  );

  router.post("/sessions/:id/recommend", async (req, res) => {
    try {
      const session = clearApproval(sessionStore.get(paramId(req)));
      if (!session.transcript?.text) {
        res
          .status(400)
          .json({ error: "Add a transcript before recommending bots." });
        return;
      }

      const recommendation = await recommendBots({
        config: { ...config, mock: session.mock },
        transcript: session.transcript.text,
        files: session.files,
        ...(session.revisionFeedback
          ? { revisionFeedback: session.revisionFeedback }
          : {}),
      });

      const saved = sessionStore.save({
        ...session,
        recommendation,
        status: "recommended",
      });
      res.json({ session: publicSession(saved) });
    } catch (error) {
      res.status(400).json({ error: errorMessage(error) });
    }
  });

  router.post("/sessions/:id/approve", (req, res) => {
    try {
      const session = sessionStore.get(paramId(req));
      const request = parseApprovalRequest(req.body);
      const saved = sessionStore.save(applyApproval(session, request));
      res.json({ session: publicSession(saved) });
    } catch (error) {
      res.status(400).json({ error: errorMessage(error) });
    }
  });

  router.post("/sessions/:id/reject", (req, res) => {
    try {
      const session = sessionStore.get(paramId(req));
      const feedback =
        typeof req.body?.feedback === "string" ? req.body.feedback.trim() : "";
      const saved = sessionStore.save(
        applyRejection(session, feedback || undefined),
      );
      res.json({ session: publicSession(saved) });
    } catch (error) {
      res.status(400).json({ error: errorMessage(error) });
    }
  });

  router.post("/sessions/:id/generate", async (req, res) => {
    try {
      const session = sessionStore.get(paramId(req));
      const { candidate, approval } = assertCanGenerate(session);
      if (!session.recommendation) {
        res.status(400).json({ error: "Missing recommendation." });
        return;
      }

      const result = await generateBotScaffold({
        outputRoot: config.outputRoot,
        sessionId: session.id,
        candidate,
        approval,
        recommendation: session.recommendation,
      });

      const saved = sessionStore.save({
        ...session,
        status: "generated",
        outputDir: result.outputDir,
      });

      res.json({ session: publicSession(saved), result });
    } catch (error) {
      const status = error instanceof ApprovalError ? 403 : 400;
      res.status(status).json({ error: errorMessage(error) });
    }
  });

  return router;
}

function paramId(req: { params: Record<string, string | string[] | undefined> }): string {
  const value = req.params.id;
  if (typeof value !== "string" || !value) {
    throw new Error("Missing session id");
  }
  return value;
}

function clearApproval(session: StudioSession): StudioSession {
  const { approval: _approval, ...rest } = session;
  return rest;
}

function publicSession(session: StudioSession) {
  return {
    ...session,
    files: session.files.map((file) => ({
      id: file.id,
      originalName: file.originalName,
      mimeType: file.mimeType,
      size: file.size,
      excerpt: file.extractedText.slice(0, 280),
    })),
  };
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}
