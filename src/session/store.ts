import { randomUUID } from "node:crypto";
import type { StudioSession } from "../core/types.js";

export class SessionStore {
  private readonly sessions = new Map<string, StudioSession>();

  create(mock: boolean): StudioSession {
    const now = new Date().toISOString();
    const session: StudioSession = {
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      mock,
      status: "collecting",
      files: [],
    };
    this.sessions.set(session.id, session);
    return session;
  }

  get(id: string): StudioSession {
    const session = this.sessions.get(id);
    if (!session) throw new Error(`Unknown session: ${id}`);
    return session;
  }

  save(session: StudioSession): StudioSession {
    const next = { ...session, updatedAt: new Date().toISOString() };
    this.sessions.set(next.id, next);
    return next;
  }
}

export const sessionStore = new SessionStore();
