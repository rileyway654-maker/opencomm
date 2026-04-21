import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../auth/authMiddleware.js";
import { localStorageProvider, uploadRoot } from "./uploadStorage.js";

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadRoot),
  filename: (_req, file, callback) => {
    const safeName = file.originalname.replace(/[^a-z0-9._-]/gi, "_");
    callback(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024
  }
});

export const uploadsRouter = Router();

uploadsRouter.use(requireAuth);

uploadsRouter.post("/", upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ message: "File is required" });
    return;
  }

  res.status(201).json({
    attachment: localStorageProvider.fromMulterFile(req.file)
  });
});
