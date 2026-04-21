import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { devFallbackStore, isDatabaseUnavailable } from "../../db/devFallbackStore.js";
import { prisma } from "../../db/prisma.js";
import { requireAuth } from "../auth/authMiddleware.js";
import { generateAiDesign } from "./aiDesignService.js";

const themeSchema = z.object({
  name: z.string().min(1).max(80),
  tokens: z.record(z.unknown())
});

const layoutSchema = z.object({
  name: z.string().min(1).max(80),
  config: z.record(z.unknown())
});

const appStateSchema = z.object({
  state: z.record(z.unknown())
});

export const customizationRouter = Router();

customizationRouter.post("/ai-design", async (req, res, next) => {
  try {
    const input = z
      .object({
        brief: z.string().min(1).max(1200).default("Radically redesign the communication platform UI.")
      })
      .parse(req.body);

    const design = await generateAiDesign(input.brief);

    res.json({ design });
  } catch (error) {
    next(error);
  }
});

customizationRouter.use(requireAuth);

customizationRouter.get("/me", async (req, res, next) => {
  try {
    try {
      const [themes, layouts] = await Promise.all([
        prisma.theme.findMany({ where: { userId: req.user!.id }, orderBy: { updatedAt: "desc" } }),
        prisma.layout.findMany({ where: { userId: req.user!.id }, orderBy: { updatedAt: "desc" } })
      ]);

      res.json({ themes, layouts, appState: null });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      res.json({ ...devFallbackStore.listCustomization(req.user!.id), storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

customizationRouter.post("/themes", async (req, res, next) => {
  try {
    const input = themeSchema.parse(req.body);
    let theme;

    try {
      theme = await prisma.theme.create({
        data: {
          userId: req.user!.id,
          name: input.name,
          tokens: input.tokens as Prisma.InputJsonObject
        }
      });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      theme = devFallbackStore.createTheme({
        userId: req.user!.id,
        name: input.name,
        tokens: input.tokens
      });
    }

    res.status(201).json({ theme });
  } catch (error) {
    next(error);
  }
});

customizationRouter.post("/layouts", async (req, res, next) => {
  try {
    const input = layoutSchema.parse(req.body);
    let layout;

    try {
      layout = await prisma.layout.create({
        data: {
          userId: req.user!.id,
          name: input.name,
          config: input.config as Prisma.InputJsonObject
        }
      });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      layout = devFallbackStore.createLayout({
        userId: req.user!.id,
        name: input.name,
        config: input.config
      });
    }

    res.status(201).json({ layout });
  } catch (error) {
    next(error);
  }
});

customizationRouter.put("/app-state", async (req, res, next) => {
  try {
    const input = appStateSchema.parse(req.body);
    const appState = devFallbackStore.saveAppState(req.user!.id, input.state);

    res.json({ appState, storage: "memory" });
  } catch (error) {
    next(error);
  }
});
