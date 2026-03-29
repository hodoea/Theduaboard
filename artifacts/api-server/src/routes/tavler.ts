import { Router, type IRouter } from "express";
import multer from "multer";
import { Client } from "@replit/object-storage";
import Database from "@replit/database";

const router: IRouter = Router();
let _storage: Client | null = null;
function getStorage(): Client {
  if (!_storage) {
    _storage = new Client();
  }
  return _storage;
}
const db = new Database();
const upload = multer({ storage: multer.memoryStorage() });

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

async function dbSet(key: string, value: any): Promise<void> {
  await db.set(key, JSON.stringify(value));
}

async function dbList(prefix: string): Promise<string[]> {
  const result = await db.list(prefix);
  if (!result.ok) return [];
  return result.value ?? [];
}

// POST /api/tavler - opprett tavle
router.post("/tavler", async (req, res) => {
  try {
    const { pasientNavn, bildeUrl, åpningslinje, bursdagDato, relasjon } = req.body;
    if (!pasientNavn) {
      res.status(400).json({ error: "pasientNavn er påkrevd" });
      return;
    }
    const slug =
      pasientNavn
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "") +
      "-" +
      Date.now().toString(36);

    const board = {
      slug,
      pasientNavn,
      bildeUrl: bildeUrl || null,
      åpningslinje: åpningslinje || null,
      bursdagDato: bursdagDato || null,
      relasjon: relasjon || null,
      opprettetVed: new Date().toISOString(),
    };

    await dbSet(`board:${slug}`, board);
    res.json({ slug, url: `/tavle/${slug}` });
  } catch (err) {
    req.log.error({ err }, "Feil ved oppretting av tavle");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// GET /api/tavler/:slug - hent tavle med tiles
router.get("/tavler/:slug", async (req, res) => {
  try {
    const board = await dbGet(`board:${req.params.slug}`);
    if (!board) {
      res.status(404).json({ error: "Tavle ikke funnet" });
      return;
    }

    const keys = await dbList(`tile:${req.params.slug}:`);
    const tiles = await Promise.all(
      keys.map((key: string) => dbGet(key))
    );

    const sortedTiles = tiles
      .filter(Boolean)
      .sort(
        (a: any, b: any) =>
          new Date(a.opprettetVed).getTime() - new Date(b.opprettetVed).getTime()
      );

    res.json({ ...board, tiles: sortedTiles });
  } catch (err) {
    req.log.error({ err }, "Feil ved henting av tavle");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// POST /api/tavler/:slug/tiles - legg til tile
router.post("/tavler/:slug/tiles", async (req, res) => {
  try {
    const board = await dbGet(`board:${req.params.slug}`);
    if (!board) {
      res.status(404).json({ error: "Tavle ikke funnet" });
      return;
    }

    const { bidragsyterNavn, melding, tileType, bildeUrl, bildetekst } = req.body;
    const tileId = `${req.params.slug}:${Date.now()}`;
    const tile = {
      id: tileId,
      boardSlug: req.params.slug,
      bidragsyterNavn: bidragsyterNavn || "Anonym",
      melding: melding || null,
      tileType: tileType || "hilsen",
      bildeUrl: bildeUrl || null,
      bildetekst: bildetekst || null,
      opprettetVed: new Date().toISOString(),
    };

    await dbSet(`tile:${tileId}`, tile);
    res.json(tile);
  } catch (err) {
    req.log.error({ err }, "Feil ved legging til tile");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// POST /api/upload - last opp bilde
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "Ingen fil lastet opp" });
      return;
    }
    const filename = `uploads/${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const storageClient = getStorage();
    const result = await storageClient.uploadFromBuffer(filename, req.file.buffer, {
      contentType: req.file.mimetype,
    });
    if (!result.ok) {
      req.log.error({ err: result.error }, "Opplasting til object storage feilet");
      res.status(500).json({ error: "Opplasting feilet" });
      return;
    }
    const urlResult = await storageClient.getSignedUrl(filename, 60 * 60 * 24 * 365);
    if (!urlResult.ok) {
      res.status(500).json({ error: "Kunne ikke hente bilde-URL" });
      return;
    }
    res.json({ url: urlResult.value });
  } catch (err) {
    req.log.error({ err }, "Feil ved bildeopplasting");
    res.status(500).json({ error: "Opplasting feilet" });
  }
});

// POST /api/setningsstarter - AI-hjelp for å finne ord
router.post("/setningsstarter", async (req, res) => {
  const { tileType, pasientNavn } = req.body;
  const startere = [
    "Å kjenne deg har gjort meg...",
    "Dette ønsker jeg for deg dette året...",
    "Hvis jeg måtte beskrive deg i ett øyeblikk ville det være...",
    "Det jeg elsker mest med deg er...",
  ];

  if (!process.env.ANTHROPIC_API_KEY) {
    const random = startere[Math.floor(Math.random() * startere.length)];
    res.json({ starter: random });
    return;
  }

  const prompt = `Noen skriver en ${tileType || "hilsen"} til ${pasientNavn || "noen de er glad i"}. Velg én av disse setningsstartere tilfeldig og returner den nøyaktig som skrevet, ingenting annet: ${startere.join(" | ")}`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY!,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-opus-4-5",
        max_tokens: 50,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = (await response.json()) as any;
    res.json({ starter: data.content[0].text.trim() });
  } catch (err) {
    req.log.error({ err }, "Feil ved setningsstarter");
    const random = startere[Math.floor(Math.random() * startere.length)];
    res.json({ starter: random });
  }
});

export default router;
