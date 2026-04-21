import { Router } from "express";
import { z } from "zod";
import { devFallbackStore, isDatabaseUnavailable } from "../../db/devFallbackStore.js";
import { prisma } from "../../db/prisma.js";
import { requireAuth } from "../auth/authMiddleware.js";

const requestSchema = z.object({
  username: z.string().min(2).max(32)
});

export const friendsRouter = Router();

friendsRouter.use(requireAuth);

const friendInclude = {
  requester: {
    select: {
      id: true,
      email: true,
      username: true,
      profile: true
    }
  },
  addressee: {
    select: {
      id: true,
      email: true,
      username: true,
      profile: true
    }
  }
};

const presentFriendship = (
  friendship: {
    id: string;
    requesterId: string;
    addresseeId: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    requester: { id: string; email: string; username: string };
    addressee: { id: string; email: string; username: string };
  },
  currentUserId: string
) => ({
  id: friendship.id,
  requesterId: friendship.requesterId,
  addresseeId: friendship.addresseeId,
  status: friendship.status,
  createdAt: friendship.createdAt,
  updatedAt: friendship.updatedAt,
  user: friendship.requesterId === currentUserId ? friendship.addressee : friendship.requester
});

friendsRouter.get("/", async (req, res, next) => {
  try {
    try {
      const rows = await prisma.friendship.findMany({
        where: {
          OR: [{ requesterId: req.user!.id }, { addresseeId: req.user!.id }]
        },
        include: friendInclude,
        orderBy: { updatedAt: "desc" }
      });
      const presented = rows.map((friendship) => presentFriendship(friendship, req.user!.id));

      res.json({
        friends: presented.filter((friendship) => friendship.status === "ACCEPTED"),
        incoming: presented.filter(
          (friendship) => friendship.status === "PENDING" && friendship.addresseeId === req.user!.id
        ),
        outgoing: presented.filter(
          (friendship) => friendship.status === "PENDING" && friendship.requesterId === req.user!.id
        )
      });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      res.json({ ...devFallbackStore.listFriendships(req.user!.id), storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

friendsRouter.get("/search", async (req, res, next) => {
  try {
    const query = z.string().max(80).default("").parse(req.query.q || "");

    try {
      const users = await prisma.user.findMany({
        where: {
          AND: [
            { id: { not: req.user!.id } },
            {
              OR: [
                { username: { contains: query, mode: "insensitive" } },
                { email: { contains: query, mode: "insensitive" } }
              ]
            }
          ]
        },
        select: {
          id: true,
          email: true,
          username: true,
          profile: true
        },
        take: 12,
        orderBy: { username: "asc" }
      });

      res.json({ users });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      res.json({ users: devFallbackStore.searchUsers(query, req.user!.id), storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

friendsRouter.post("/requests", async (req, res, next) => {
  try {
    const input = requestSchema.parse(req.body);

    try {
      const addressee = await prisma.user.findUnique({
        where: { username: input.username },
        select: { id: true }
      });

      if (!addressee) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      if (addressee.id === req.user!.id) {
        res.status(400).json({ message: "You cannot add yourself" });
        return;
      }

      const existing = await prisma.friendship.findFirst({
        where: {
          OR: [
            { requesterId: req.user!.id, addresseeId: addressee.id },
            { requesterId: addressee.id, addresseeId: req.user!.id }
          ]
        },
        include: friendInclude
      });

      if (existing) {
        res.json({ friendship: presentFriendship(existing, req.user!.id) });
        return;
      }

      const friendship = await prisma.friendship.create({
        data: {
          requesterId: req.user!.id,
          addresseeId: addressee.id
        },
        include: friendInclude
      });

      res.status(201).json({ friendship: presentFriendship(friendship, req.user!.id) });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      const friendship = devFallbackStore.createFriendRequest({
        requesterId: req.user!.id,
        addresseeUsername: input.username
      });
      res.status(201).json({ friendship, storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

friendsRouter.post("/requests/:id/accept", async (req, res, next) => {
  try {
    try {
      const existing = await prisma.friendship.findFirst({
        where: {
          id: req.params.id,
          addresseeId: req.user!.id,
          status: "PENDING"
        }
      });

      if (!existing) {
        res.status(404).json({ message: "Friend request not found" });
        return;
      }

      const friendship = await prisma.friendship.update({
        where: { id: req.params.id },
        data: { status: "ACCEPTED" },
        include: friendInclude
      });

      res.json({ friendship: presentFriendship(friendship, req.user!.id) });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      const friendship = devFallbackStore.acceptFriendRequest({
        friendshipId: req.params.id,
        userId: req.user!.id
      });
      res.json({ friendship, storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

friendsRouter.delete("/:id", async (req, res, next) => {
  try {
    try {
      await prisma.friendship.delete({
        where: { id: req.params.id }
      });

      res.status(204).send();
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      devFallbackStore.removeFriendship({
        friendshipId: req.params.id,
        userId: req.user!.id
      });
      res.status(204).send();
    }
  } catch (error) {
    next(error);
  }
});
