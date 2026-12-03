import type { RequestHandler } from "express";
import { progressService } from "../services/progress/progress.service.js";
import { requestUser } from "../utils/request-user.js";

export const getProgress: RequestHandler = async (req, res) => {
  const progress = await progressService.get(requestUser(req).id);
  res.json(progress);
};
