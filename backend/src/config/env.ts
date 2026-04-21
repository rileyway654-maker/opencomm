import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.string().default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().default(5000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5180"),
  DATABASE_URL: z.string().default("postgresql://opencomm:opencomm@localhost:5432/opencomm?schema=public"),
  JWT_SECRET: z.string().default("dev-only-change-me"),
  UPLOAD_DIR: z.string().default("./data/uploads"),
  GENERAL_RATE_LIMIT_PER_MINUTE: z.coerce.number().default(120),
  AUTH_RATE_LIMIT_PER_MINUTE: z.coerce.number().default(10),
  UPLOAD_RATE_LIMIT_PER_MINUTE: z.coerce.number().default(20),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-5"),
  TOGETHER_API_KEY: z.string().optional(),
  TOGETHER_BASE_URL: z.string().default("https://api.together.xyz/v1"),
  TOGETHER_MODEL: z.string().default("openai/gpt-oss-20b")
});

const parsed = schema.parse(process.env);

export const env = {
  nodeEnv: parsed.NODE_ENV,
  host: parsed.HOST,
  port: parsed.PORT,
  clientOrigin: parsed.CLIENT_ORIGIN,
  databaseUrl: parsed.DATABASE_URL,
  jwtSecret: parsed.JWT_SECRET,
  uploadDir: parsed.UPLOAD_DIR,
  generalRateLimitPerMinute: parsed.GENERAL_RATE_LIMIT_PER_MINUTE,
  authRateLimitPerMinute: parsed.AUTH_RATE_LIMIT_PER_MINUTE,
  uploadRateLimitPerMinute: parsed.UPLOAD_RATE_LIMIT_PER_MINUTE,
  openAiApiKey: parsed.OPENAI_API_KEY,
  openAiModel: parsed.OPENAI_MODEL,
  togetherApiKey: parsed.TOGETHER_API_KEY,
  togetherBaseUrl: parsed.TOGETHER_BASE_URL,
  togetherModel: parsed.TOGETHER_MODEL
};
