import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { aiRateLimit } from "../middleware/rate-limit.middleware.js";
import { authRouter } from "./auth.routes.js";
import { userRouter } from "./user.routes.js";
import { conversationRouter } from "./conversation.routes.js";
import { mimicRouter } from "./mimic.routes.js";
import { notesRouter } from "./notes.routes.js";
import { progressRouter } from "./progress.routes.js";
import { reviewRouter } from "./review.routes.js";
import { streakRouter } from "./streak.routes.js";
import { writingRouter } from "./writing.routes.js";

export const router = Router();

router.use("/auth", authRouter);
router.use("/users", userRouter);
router.use("/writing", requireAuth, aiRateLimit, writingRouter);
router.use("/streak", requireAuth, streakRouter);
router.use("/notes", requireAuth, notesRouter);
router.use("/reviews", requireAuth, reviewRouter);
router.use("/progress", requireAuth, progressRouter);
router.use("/mimic", requireAuth, aiRateLimit, mimicRouter);
router.use("/conversations", requireAuth, aiRateLimit, conversationRouter);
