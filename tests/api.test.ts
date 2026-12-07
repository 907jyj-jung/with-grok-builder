import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { loadConfig } from "../src/config.js";
import { createApp } from "../src/server/app.js";

describe("HTTP API approval flow", () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const config = loadConfig({ mock: true });
    const app = createApp(config);
    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => resolve());
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Failed to bind test server");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("blocks generate until approve, then writes scaffold metadata", async () => {
    const created = await fetch(`${baseUrl}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mock: true }),
    }).then((r) => r.json());
    const id = created.session.id as string;

    const form = new FormData();
    form.append(
      "text",
      "I copy CSV sales exports into Sheets and draft Slack summaries every Monday.",
    );
    await fetch(`${baseUrl}/api/sessions/${id}/transcript`, {
      method: "POST",
      body: form,
    });

    const recommended = await fetch(`${baseUrl}/api/sessions/${id}/recommend`, {
      method: "POST",
    }).then((r) => r.json());
    const candidate = recommended.session.recommendation.candidates[0];

    const blocked = await fetch(`${baseUrl}/api/sessions/${id}/generate`, {
      method: "POST",
    });
    expect(blocked.status).toBe(403);

    const approved = await fetch(`${baseUrl}/api/sessions/${id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        candidateId: candidate.id,
        acceptedToolIds: candidate.requiredTools.map(
          (tool: { id: string }) => tool.id,
        ),
        explicitApproval: true,
      }),
    });
    expect(approved.status).toBe(200);

    const generated = await fetch(`${baseUrl}/api/sessions/${id}/generate`, {
      method: "POST",
    }).then(async (r) => ({ status: r.status, body: await r.json() }));
    expect(generated.status).toBe(200);
    expect(generated.body.result.outputDir).toContain("output");
    expect(generated.body.result.artifacts.length).toBeGreaterThan(0);
  });
});
