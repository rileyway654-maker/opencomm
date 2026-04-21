import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

const oneMinute = 60 * 1000;

export const generalRateLimit = rateLimit({
  windowMs: oneMinute,
  limit: env.generalRateLimitPerMinute,
  standardHeaders: true,
  legacyHeaders: false
});

export const authRateLimit = rateLimit({
  windowMs: oneMinute,
  limit: env.authRateLimitPerMinute,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Try again shortly." }
});

export const uploadRateLimit = rateLimit({
  windowMs: oneMinute,
  limit: env.uploadRateLimitPerMinute,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Upload rate limit reached. Try again shortly." }
});
