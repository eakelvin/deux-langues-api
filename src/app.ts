import cors from "cors";
import express from "express";
import helmet from "helmet";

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
    }),
  );
  app.use(requireLocalOrigin);
  app.use(express.json());
  
  app.use(router);
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
