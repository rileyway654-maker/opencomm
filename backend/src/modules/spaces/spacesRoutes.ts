import { Router } from "express";
import { z } from "zod";
import { devFallbackStore, isDatabaseUnavailable } from "../../db/devFallbackStore.js";
import { prisma } from "../../db/prisma.js";
import { requireAuth } from "../auth/authMiddleware.js";

const createSpaceSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/)
});

export const spacesRouter = Router();

spacesRouter.use(requireAuth);

spacesRouter.get("/", async (req, res, next) => {
  try {
    try {
      const spaces = await prisma.space.findMany({
        where: {
          members: {
            some: {
              userId: req.user!.id
            }
          }
        },
        include: {
          categories: {
            orderBy: { position: "asc" },
            include: { channels: { orderBy: { position: "asc" } } }
          },
          channels: {
            where: { categoryId: null },
            orderBy: { position: "asc" }
          }
        }
      });

      res.json({ spaces });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      res.json({ spaces: devFallbackStore.listSpacesForUser(req.user!.id), storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

spacesRouter.post("/", async (req, res, next) => {
  try {
    const input = createSpaceSchema.parse(req.body);
    let space;

    try {
      space = await prisma.$transaction(async (tx) => {
      const createdSpace = await tx.space.create({
        data: {
          name: input.name,
          slug: input.slug,
          ownerId: req.user!.id,
          members: {
            create: {
              userId: req.user!.id
            }
          },
          roles: {
            create: {
              name: "Admin",
              position: 100,
              permissions: {
                manageSpace: true,
                manageRoles: true,
                manageChannels: true,
                moderateMessages: true
              }
            }
          },
          categories: {
            create: {
              name: "General",
              position: 0
            }
          }
        }
      });

      const category = await tx.category.findFirstOrThrow({
        where: {
          spaceId: createdSpace.id,
          name: "General"
        }
      });

      await tx.channel.createMany({
        data: [
          { spaceId: createdSpace.id, categoryId: category.id, name: "general", type: "TEXT", position: 0 },
          { spaceId: createdSpace.id, categoryId: category.id, name: "voice", type: "VOICE", position: 1 }
        ]
      });

      return tx.space.findUniqueOrThrow({
        where: { id: createdSpace.id },
        include: {
          categories: {
            include: {
              channels: true
            }
          }
        }
      });
      });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      space = devFallbackStore.createSpace({
        ownerId: req.user!.id,
        name: input.name,
        slug: input.slug
      });
    }

    res.status(201).json({ space });
  } catch (error) {
    next(error);
  }
});
