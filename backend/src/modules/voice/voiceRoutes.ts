import { Router } from "express";
import { requireAuth } from "../auth/authMiddleware.js";

export const voiceRouter = Router();

voiceRouter.use(requireAuth);

voiceRouter.post("/token", (req, res) => {
  res.status(501).json({
    message: "Voice tokens are planned for phase 4.",
    architecture: "Use LiveKit OSS or Mediasoup with coturn after channel permission checks."
  });
});
