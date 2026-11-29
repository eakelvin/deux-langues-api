import type { ErrorRequestHandler } from "express";
import { HttpError } from "../utils/http-error.js";

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }

  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ message: 'Invalid JSON format in request body' });
    return;
  }

  if (isEntityTooLarge(err)) {
    res.status(413).json({ message: "Request body is too large" });
    return;
  }

  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};

function isEntityTooLarge(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "type" in err &&
    err.type === "entity.too.large"
  );
}
