import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "path";
import fs from "fs";
import router from "./routes";
import { logger } from "./lib/logger";
import Database from "@replit/database";
import { ObjectStorageService } from "./lib/objectStorage";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const db = new Database();
const objectStorageService = new ObjectStorageService();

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

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function normalizeBildeUrl(rawBildeUrl: string): string {
  if (rawBildeUrl.startsWith("/api/storage/objects/")) {
    return rawBildeUrl;
  }
  if (rawBildeUrl.startsWith("/objects/")) {
    return `/api/storage${rawBildeUrl}`;
  }
  try {
    const normalized = objectStorageService.normalizeObjectEntityPath(rawBildeUrl);
    if (normalized !== rawBildeUrl && normalized.startsWith("/objects/")) {
      return `/api/storage${normalized}`;
    }
    return normalized;
  } catch {
    return rawBildeUrl;
  }
}

const BURSDAGSTAVLE_DIST = path.resolve(__dirname, "../../bursdagstavle/dist/public");
const BURSDAGSTAVLE_PUBLIC = path.resolve(__dirname, "../../bursdagstavle/public");

function readBuiltIndexHtml(): string | null {
  const indexPath = path.join(BURSDAGSTAVLE_DIST, "index.html");
  if (fs.existsSync(indexPath)) {
    return fs.readFileSync(indexPath, "utf-8");
  }
  return null;
}

app.get("/tavle/:slug", async (req, res) => {
  const { slug } = req.params;
  const board = await dbGet(`board:${slug}`);

  const base = `${req.protocol}://${req.get("host")}`;

  if (!board) {
    res.status(404).send(`<!DOCTYPE html>
<html lang="no">
<head>
  <meta charset="UTF-8" />
  <title>Tavle ikke funnet</title>
  <meta http-equiv="refresh" content="0;url=/404" />
</head>
<body>Tavle ikke funnet. <a href="/404">Gå til feilside</a>.</body>
</html>`);
    return;
  }

  const navn = escapeHtml(board.pasientNavn || "deg");
  const title = `${navn}s Bursdagstavle 🎂`;
  const description = `Legg til en bursdagshilsen og et minne til ${navn}. Tar to minutter — ingen konto nødvendig.`;
  const ogUrl = escapeHtml(`${base}/tavle/${slug}`);

  let ogImage: string;
  if (board.bildeUrl) {
    const normalized = normalizeBildeUrl(board.bildeUrl);
    if (normalized.startsWith("http://") || normalized.startsWith("https://")) {
      ogImage = escapeHtml(normalized);
    } else {
      ogImage = escapeHtml(`${base}${normalized}`);
    }
  } else {
    ogImage = escapeHtml(`${base}/opengraph.jpg`);
  }

  const builtHtml = readBuiltIndexHtml();

  let html: string;
  if (builtHtml) {
    const ogTags = `<title>${title}</title>
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:url" content="${ogUrl}" />
  <meta property="og:type" content="website" />`;
    html = builtHtml.replace("<head>", `<head>\n  ${ogTags}`);
  } else {
    const devOrigin = process.env.VITE_DEV_URL || "http://localhost:5173";
    html = `<!DOCTYPE html>
<html lang="no">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1" />
  <title>${title}</title>
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:url" content="${ogUrl}" />
  <meta property="og:type" content="website" />
</head>
<body>
  <div id="root"></div>
  <script>window.location.href = "${escapeHtml(devOrigin)}/tavle/${escapeHtml(slug)}";</script>
</body>
</html>`;
  }

  res.status(200).type("html").send(html);
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api", router);

app.use("/api/{*splat}", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

const builtDistExists = fs.existsSync(BURSDAGSTAVLE_DIST);
if (builtDistExists) {
  app.use(express.static(BURSDAGSTAVLE_DIST));
  app.get("/{*path}", (_req, res) => {
    res.sendFile(path.join(BURSDAGSTAVLE_DIST, "index.html"));
  });
} else if (fs.existsSync(BURSDAGSTAVLE_PUBLIC)) {
  app.use(express.static(BURSDAGSTAVLE_PUBLIC));
}

export default app;
