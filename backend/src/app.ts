import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { authRouter } from "./modules/auth/authRoutes.js";
import { chatRouter } from "./modules/chat/chatRoutes.js";
import { customizationRouter } from "./modules/customization/customizationRoutes.js";
import { friendsRouter } from "./modules/friends/friendsRoutes.js";
import { spacesRouter } from "./modules/spaces/spacesRoutes.js";
import { uploadsRouter } from "./modules/uploads/uploadsRoutes.js";
import { voiceRouter } from "./modules/voice/voiceRoutes.js";
import { authRateLimit, generalRateLimit, uploadRateLimit } from "./middleware/rateLimit.js";

export const createApp = () => {
  const app = express();

  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true
    })
  );
  app.use(express.json({ limit: "4mb" }));
  app.use(generalRateLimit);

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "opencomm",
      customizationCore: true
    });
  });

  app.use("/api/auth", authRateLimit, authRouter);
  app.use("/api/spaces", spacesRouter);
  app.use("/api/chat", chatRouter);
  app.use("/api/customization", customizationRouter);
  app.use("/api/friends", friendsRouter);
  app.use("/api/uploads", uploadRateLimit, uploadsRouter);
  app.use("/api/voice", voiceRouter);

  app.use((_req, res) => {
    res.status(404).json({ message: "Route not found" });
  });

  app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(error);
    res.status(500).json({ message: error.message || "Unexpected server error" });
  });

  return app;
};
