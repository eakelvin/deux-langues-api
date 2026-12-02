import type { PublicUser } from "../services/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      /** Set by `requireAuth` after a valid session is loaded. */
      user?: PublicUser;
      /** Current auth session row id (for multi-device management). */
      sessionId?: string;
    }
  }
}

export {};
