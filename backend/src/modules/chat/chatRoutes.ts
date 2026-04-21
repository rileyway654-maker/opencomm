import { Router } from "express";
import { z } from "zod";
import { devFallbackStore, isDatabaseUnavailable } from "../../db/devFallbackStore.js";
import { prisma } from "../../db/prisma.js";
import { requireAuth } from "../auth/authMiddleware.js";

const messageSchema = z.object({
  channelId: z.string().min(1),
  content: z.string().min(1).max(4000),
  parentId: z.string().optional()
});

const directConversationSchema = z.object({
  username: z.string().min(2).max(32)
});

export const chatRouter = Router();

chatRouter.use(requireAuth);

chatRouter.get("/conversations", async (req, res, next) => {
  try {
    try {
      const conversations = await prisma.conversation.findMany({
        where: {
          participants: {
            some: { userId: req.user!.id }
          }
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  username: true,
                  profile: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: "desc" }
      });

      res.json({
        conversations: conversations.map((conversation) => ({
          ...conversation,
          participants: conversation.participants.map((participant) => participant.user)
        }))
      });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      res.json({ conversations: devFallbackStore.listConversations(req.user!.id), storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

chatRouter.post("/conversations/direct", async (req, res, next) => {
  try {
    const input = directConversationSchema.parse(req.body);

    try {
      const otherUser = await prisma.user.findUnique({
        where: { username: input.username },
        select: { id: true }
      });

      if (!otherUser) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      if (otherUser.id === req.user!.id) {
        res.status(400).json({ message: "You cannot message yourself" });
        return;
      }

      const conversation = await prisma.conversation.create({
        data: {
          type: "DM",
          participants: {
            create: [{ userId: req.user!.id }, { userId: otherUser.id }]
          }
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  username: true,
                  profile: true
                }
              }
            }
          }
        }
      });

      res.status(201).json({
        conversation: {
          ...conversation,
          participants: conversation.participants.map((participant) => participant.user)
        }
      });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      const conversation = devFallbackStore.createDirectConversation({
        userId: req.user!.id,
        username: input.username
      });
      res.status(201).json({ conversation, storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

chatRouter.get("/conversations/:conversationId/messages", async (req, res, next) => {
  try {
    try {
      const messages = await prisma.message.findMany({
        where: {
          conversationId: req.params.conversationId,
          deletedAt: null,
          conversation: {
            participants: {
              some: { userId: req.user!.id }
            }
          }
        },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              profile: true
            }
          },
          attachments: true,
          reactions: true
        },
        orderBy: { createdAt: "asc" }
      });

      res.json({ messages });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      res.json({
        messages: devFallbackStore.listConversationMessages(req.params.conversationId),
        storage: "memory"
      });
    }
  } catch (error) {
    next(error);
  }
});

chatRouter.post("/conversations/:conversationId/messages", async (req, res, next) => {
  try {
    const input = z.object({ content: z.string().min(1).max(4000) }).parse(req.body);

    try {
      const message = await prisma.message.create({
        data: {
          conversationId: req.params.conversationId,
          authorId: req.user!.id,
          content: input.content
        },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              profile: true
            }
          },
          attachments: true,
          reactions: true
        }
      });

      res.status(201).json({ message });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      const message = devFallbackStore.createConversationMessage({
        conversationId: req.params.conversationId,
        authorId: req.user!.id,
        content: input.content
      });
      res.status(201).json({ message, storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

chatRouter.get("/channels/:channelId/messages", async (req, res, next) => {
  try {
    try {
      const messages = await prisma.message.findMany({
        where: {
          channelId: req.params.channelId,
          deletedAt: null
        },
        orderBy: { createdAt: "asc" },
        take: 80,
        include: {
          author: {
            select: {
              id: true,
              username: true,
              profile: true
            }
          }
          ,
          attachments: true,
          reactions: true
        }
      });

      res.json({ messages });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      res.json({ messages: devFallbackStore.listMessages(req.params.channelId), storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});

chatRouter.post("/messages", async (req, res, next) => {
  try {
    const input = messageSchema.parse(req.body);
    try {
      const message = await prisma.message.create({
        data: {
          channelId: input.channelId,
          authorId: req.user!.id,
          parentId: input.parentId,
          content: input.content
        },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              profile: true
            }
          }
          ,
          attachments: true,
          reactions: true
        }
      });

      res.status(201).json({ message });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error;
      }

      const message = devFallbackStore.createMessage({
        channelId: input.channelId,
        authorId: req.user!.id,
        content: input.content
      });
      res.status(201).json({ message, storage: "memory" });
    }
  } catch (error) {
    next(error);
  }
});
