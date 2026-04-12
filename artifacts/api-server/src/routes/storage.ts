import { Router, type IRouter, type Request, type Response } from "express";
import { Readable } from "stream";
import { randomUUID } from "crypto";
import multer from "multer";
import { Jimp } from "jimp";
import Database from "@replit/database";
import {
  RequestUploadUrlBody,
  RequestUploadUrlResponse,
} from "@workspace/api-zod";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();
const db = new Database();

const memUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const MAX_DIMENSION = 1200;

async function dbGet(key: string): Promise<any> {
  const result = await db.get(key);
  if (!result.ok) return null;
  const val = result.value;
  if (val === null || val === undefined) return null;
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return val; }
  }
  return val;
}

async function resizeImageBuffer(buffer: Buffer): Promise<{ buffer: Buffer; mime: string }> {
  const image = await Jimp.fromBuffer(buffer);
  const { width, height } = image.bitmap;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    if (width >= height) {
      image.resize({ w: MAX_DIMENSION });
    } else {
      image.resize({ h: MAX_DIMENSION });
    }
  }
  const resized = await image.getBuffer("image/jpeg", { quality: 88 });
  return { buffer: resized, mime: "image/jpeg" };
}

/**
 * POST /upload
 *
 * Receives a file via multipart/form-data, resizes if needed (max 1200px),
 * stores the JPEG in the database at key image:{uuid}, and returns a
 * short URL /api/images/{uuid} that the client can use in tile JSON.
 */
router.post("/upload", memUpload.single("file"), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    const { buffer } = await resizeImageBuffer(req.file.buffer);
    const id = randomUUID();
    const base64 = buffer.toString("base64");
    await db.set(`image:${id}`, base64);
    res.json({ url: `/api/images/${id}` });
  } catch (err) {
    req.log.error({ err }, "Image upload failed");
    res.status(500).json({ error: "Upload failed" });
  }
});

/**
 * GET /images/:id
 *
 * Serves a stored image by ID. The image is stored as raw base64 in the DB.
 */
router.get("/images/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
      res.status(400).json({ error: "Invalid image ID" });
      return;
    }
    const base64 = await dbGet(`image:${id}`);
    if (!base64 || typeof base64 !== "string") {
      res.status(404).json({ error: "Image not found" });
      return;
    }
    const buffer = Buffer.from(base64, "base64");
    res
      .set("Content-Type", "image/jpeg")
      .set("Cache-Control", "public, max-age=31536000, immutable")
      .send(buffer);
  } catch (err) {
    req.log.error({ err }, "Image serve failed");
    res.status(500).json({ error: "Failed to serve image" });
  }
});

/**
 * POST /storage/uploads/request-url
 *
 * Request a presigned URL for file upload.
 * The client sends JSON metadata (name, size, contentType) — NOT the file.
 * Then uploads the file directly to the returned presigned URL.
 */
router.post("/storage/uploads/request-url", async (req: Request, res: Response) => {
  const parsed = RequestUploadUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  try {
    const { name, size, contentType } = parsed.data;

    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

    res.json(
      RequestUploadUrlResponse.parse({
        uploadURL,
        objectPath,
        metadata: { name, size, contentType },
      }),
    );
  } catch (error) {
    req.log.error({ err: error }, "Error generating upload URL");
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
});

/**
 * GET /storage/public-objects/*
 *
 * Serve public assets from PUBLIC_OBJECT_SEARCH_PATHS.
 * These are unconditionally public — no authentication or ACL checks.
 * IMPORTANT: Always provide this endpoint when object storage is set up.
 */
router.get("/storage/public-objects/*filePath", async (req: Request, res: Response) => {
  try {
    const raw = req.params.filePath;
    const filePath = Array.isArray(raw) ? raw.join("/") : raw;
    const file = await objectStorageService.searchPublicObject(filePath);
    if (!file) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    const response = await objectStorageService.downloadObject(file);

    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));

    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body as ReadableStream<Uint8Array>);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    req.log.error({ err: error }, "Error serving public object");
    res.status(500).json({ error: "Failed to serve public object" });
  }
});

/**
 * GET /storage/objects/*
 *
 * Serve object entities from PRIVATE_OBJECT_DIR.
 * These are served from a separate path from /public-objects and can optionally
 * be protected with authentication or ACL checks based on the use case.
 */
router.get("/storage/objects/*path", async (req: Request, res: Response) => {
  try {
    const raw = req.params.path;
    const wildcardPath = Array.isArray(raw) ? raw.join("/") : raw;
    const objectPath = `/objects/${wildcardPath}`;
    const objectFile = await objectStorageService.getObjectEntityFile(objectPath);

    const response = await objectStorageService.downloadObject(objectFile);

    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));

    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body as ReadableStream<Uint8Array>);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      req.log.warn({ err: error }, "Object not found");
      res.status(404).json({ error: "Object not found" });
      return;
    }
    req.log.error({ err: error }, "Error serving object");
    res.status(500).json({ error: "Failed to serve object" });
  }
});

export default router;
