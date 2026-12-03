import type { RequestHandler } from "express";
import { streakService } from "../services/streak.service.js";
import { requestUser } from "../utils/request-user.js";

export const getStreak: RequestHandler = async (req, res) => {
  const streak = await streakService.get(requestUser(req).id);
  res.json(streak);
};
