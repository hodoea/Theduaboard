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
  const age = (() => {
    if (!board.bursdagDato) return null;
    const bday = new Date(board.bursdagDato);
    if (isNaN(bday.getTime())) return null;
    const today = new Date();
    let a = today.getFullYear() - bday.getFullYear();
    const m = today.getMonth() - bday.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < bday.getDate())) a--;
    return a > 0 ? a : null;
  })();
  const title = age !== null ? `Hurra! ${navn} fyller ${age} år 🎂` : `Hurra! ${navn} har bursdag 🎂`;
  const description = `Her er en liten hjemmelaget bursdagstavle for ${navn} — legg igjen en hilsen eller et bilde sammen med oss, så lager vi en vakker kollasje fra alle som er glad i ${navn}.`;
  const ogUrl = escapeHtml(`${base}/tavle/${slug}`);
  const ogImage = "https://bursdagstavle.replit.app/images/og-thumbnail.png";

  const builtHtml = readBuiltIndexHtml();

  const ogTags = `<title>${title}</title>
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:url" content="${ogUrl}" />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${ogImage}" />`;

  let html: string;
  if (builtHtml) {
    html = builtHtml.replace("<head>", `<head>\n  ${ogTags}`);
  } else {
    const devOrigin = process.env.VITE_DEV_URL || "http://localhost:5173";
    html = `<!DOCTYPE html>
<html lang="no">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1" />
  ${ogTags}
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

async function dbList(prefix: string): Promise<string[]> {
  const result = await db.list(prefix);
  if (!result.ok) return [];
  return result.value ?? [];
}

app.get("/admin/admintavler", async (_req, res) => {
  const keys = await dbList("board:");
  const boards: Array<{ slug: string; navn: string; opprettet: string; antallTiles: number }> = [];
  await Promise.all(
    keys.map(async (key) => {
      const board = await dbGet(key);
      if (!board) return;
      const slug = key.replace(/^board:/, "");
      const tileKeys = await dbList(`tile:${slug}:`);
      boards.push({
        slug,
        navn: board.pasientNavn || slug,
        opprettet: board.opprettetVed ? new Date(board.opprettetVed).toLocaleDateString("no-NO") : "–",
        antallTiles: tileKeys.length,
      });
    })
  );
  boards.sort((a, b) => b.opprettet.localeCompare(a.opprettet));

  const rows = boards.map(b => `
    <tr>
      <td><a href="/tavle/${b.slug}">${b.navn}</a></td>
      <td>${b.opprettet}</td>
      <td>${b.antallTiles}</td>
      <td><a href="/tavle/${b.slug}">/tavle/${b.slug}</a></td>
    </tr>`).join("");

  res.type("html").send(`<!DOCTYPE html>
<html lang="no">
<head><meta charset="UTF-8"><title>Admin – alle tavler</title></head>
<body>
<h1>Alle tavler (${boards.length})</h1>
<table border="1" cellpadding="6" cellspacing="0">
  <thead>
    <tr>
      <th>Navn</th>
      <th>Opprettet</th>
      <th>Antall hilsener</th>
      <th>Lenke</th>
    </tr>
  </thead>
  <tbody>${rows}</tbody>
</table>
</body>
</html>`);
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
