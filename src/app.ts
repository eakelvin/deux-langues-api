import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";

import { requireCsrfOrigin } from "./middleware/csrf.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { isLocalOrigin, requireLocalOrigin } from "./middleware/local-origin.middleware.js";
import { notFoundMiddleware } from "./middleware/not-found.middleware.js";
import { router } from "./routes/index.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (isLocalOrigin(origin)) {
          callback(null, origin ?? true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(requireLocalOrigin);
  app.use(requireCsrfOrigin);
  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      message: "Server is running",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV
    });
  });

  app.use(router);
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
