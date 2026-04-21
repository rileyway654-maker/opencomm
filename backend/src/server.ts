import { createServer } from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { registerRealtime } from "./realtime/registerRealtime.js";
import { ensureUploadDir } from "./modules/uploads/uploadStorage.js";

const start = async () => {
  await ensureUploadDir();

  const app = createApp();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true
    }
  });

  registerRealtime(io);

  httpServer.listen(env.port, env.host, () => {
    console.log(`Open Comm backend listening on http://${env.host}:${env.port}`);
  });
};

start().catch((error) => {
  console.error("Failed to start backend", error);
  process.exit(1);
});
