import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { devFallbackStore, isDatabaseUnavailable } from "../../db/devFallbackStore.js";
import { requireAuth, signToken } from "./authMiddleware.js";

const credentialsSchema = z.object({
  email: z.string().email(),
  username: z.string().min(2).max(32).optional(),
  password: z.string().min(8).max(128)
});

const profileSchema = z.object({
  username: z.string().min(2).max(32)
});

export const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    const input = credentialsSchema.required({ username: true }).parse(req.body);
    const passwordHash = await bcrypt.hash(input.password, 12);

    try {
      const user = await prisma.user.create({
        data: {
          email: input.email.toLowerCase(),
          username: input.username,
          passwordHash,
          profile: {
            create: {
              displayName: input.username
            }
          }
        },
        select: {
          id: true,
          email: true,
          username: true
        }
      });

      res.status(201).json({ user, token: signToken(user) });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      const user = devFallbackStore.createUser({
        email: input.email,
        username: input.username,
        passwordHash
      });
      res.status(201).json({ user, token: signToken(user), storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const input = credentialsSchema.omit({ username: true }).parse(req.body);
    let user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() }
    }).catch((error) => {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      return devFallbackStore.findUserByEmail(input.email);
    });

    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    const publicUser = {
      id: user.id,
      email: user.email,
      username: user.username
    };

    res.json({ user: publicUser, token: signToken(publicUser) });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const input = profileSchema.parse(req.body);

    try {
      const user = await prisma.user.update({
        where: { id: req.user!.id },
        data: {
          username: input.username,
          profile: {
            upsert: {
              create: { displayName: input.username },
              update: { displayName: input.username }
            }
          }
        },
        select: {
          id: true,
          email: true,
          username: true
        }
      });

      res.json({ user });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      const user = devFallbackStore.updateUser({
        userId: req.user!.id,
        username: input.username
      });
      res.json({ user, storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});
