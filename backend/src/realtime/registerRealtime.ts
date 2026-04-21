import type { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../db/prisma.js";
import type { AuthUser } from "../modules/auth/authMiddleware.js";

type AuthedSocket = Socket & {
  user?: AuthUser;
};

const channelRoom = (channelId: string) => `channel:${channelId}`;

export const registerRealtime = (io: Server) => {
  io.use((socket: AuthedSocket, next) => {
    const token = socket.handshake.auth.token;

    if (!token || typeof token !== "string") {
      next(new Error("Authentication required"));
      return;
    }

    try {
      socket.user = jwt.verify(token, env.jwtSecret) as AuthUser;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket: AuthedSocket) => {
    socket.join(`user:${socket.user!.id}`);

    socket.on("channel:join", async ({ channelId }, callback = () => {}) => {
      const allowed = await prisma.spaceMember.findFirst({
        where: {
          userId: socket.user!.id,
          space: {
            channels: {
              some: {
                id: channelId
              }
            }
          }
        }
      });

      if (!allowed) {
        callback({ ok: false, error: "Channel access denied" });
        return;
      }

      socket.join(channelRoom(channelId));
      callback({ ok: true });
    });

    socket.on("message:create", async ({ channelId, content, parentId }, callback = () => {}) => {
      const trimmed = typeof content === "string" ? content.trim() : "";

      if (!trimmed) {
        callback({ ok: false, error: "Message content is required" });
        return;
      }

      const message = await prisma.message.create({
        data: {
          channelId,
          authorId: socket.user!.id,
          parentId,
          content: trimmed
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

      io.to(channelRoom(channelId)).emit("message:new", message);
      callback({ ok: true, message });
    });

    socket.on("typing:start", ({ channelId }) => {
      socket.to(channelRoom(channelId)).emit("typing:start", {
        channelId,
        user: socket.user
      });
    });

    socket.on("typing:stop", ({ channelId }) => {
      socket.to(channelRoom(channelId)).emit("typing:stop", {
        channelId,
        user: socket.user
      });
    });
  });
};
