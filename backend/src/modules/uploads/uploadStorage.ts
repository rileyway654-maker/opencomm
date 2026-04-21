import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env.js";

export const uploadRoot = path.resolve(env.uploadDir);

export const ensureUploadDir = async () => {
  await fs.mkdir(uploadRoot, { recursive: true });
};

export type StoredFile = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  localPath: string;
  publicUrl: string;
};

export type StorageProvider = {
  kind: "local";
  ensureReady: () => Promise<void>;
  fromMulterFile: (file: Express.Multer.File) => StoredFile;
};

export const localStorageProvider: StorageProvider = {
  kind: "local",
  ensureReady: ensureUploadDir,
  fromMulterFile: (file) => ({
    fileName: file.originalname,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    localPath: file.path,
    publicUrl: `/uploads/${path.basename(file.path)}`
  })
};
