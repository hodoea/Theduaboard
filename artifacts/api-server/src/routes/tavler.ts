import { Router, type IRouter } from "express";
import Database from "@replit/database";
import { ObjectStorageService } from "../lib/objectStorage";

const router: IRouter = Router();
const db = new Database();
const objectStorageService = new ObjectStorageService();

// @replit/database v3 returns Result objects: { ok: true, value } | { ok: false, error }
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

function normalizeBildeUrl(rawBildeUrl: string | null | undefined): string | null {
  if (!rawBildeUrl) return null;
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

// POST /api/tavler - opprett tavle
router.post("/tavler", async (req, res) => {
  try {
    const { pasientNavn, alder, bildeUrl, bildejustering, åpningslinje, bursdagDato, relasjon, banner_theme, banner_custom_url, splash_message } = req.body;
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

    const validThemes = ["navy", "rose", "sky", "cream", "pink", "green", "healing", "strength", "comfort", "custom"];
    const board = {
      slug,
      pasientNavn,
      alder: alder != null ? Number(alder) : null,
      bildeUrl: normalizeBildeUrl(bildeUrl),
      bildejustering: bildejustering ?? null,
      åpningslinje: åpningslinje || null,
      bursdagDato: bursdagDato || null,
      relasjon: relasjon || null,
      banner_theme: validThemes.includes(banner_theme) ? banner_theme : "navy",
      banner_custom_url: banner_custom_url ? normalizeBildeUrl(banner_custom_url) : null,
      introFotoUrl: null,
      splash_message: splash_message || "Hope this cheers you up",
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

    interface StoredTile { opprettetVed: string; [key: string]: unknown }
    const sortedTiles = (tiles as (StoredTile | null)[])
      .filter((t): t is StoredTile => t !== null)
      .sort((a, b) =>
        new Date(a.opprettetVed).getTime() - new Date(b.opprettetVed).getTime()
      );

    const splash_message = board.splash_message ?? "Hope this cheers you up";
    res.json({ ...board, splash_message, tiles: sortedTiles });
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

    const { bidragsyterNavn, melding, tileType, bildeUrl, bildetekst, tileIllustrasjon } = req.body;
    const tileId = `${req.params.slug}:${Date.now()}`;
    const tile = {
      id: tileId,
      boardSlug: req.params.slug,
      bidragsyterNavn: bidragsyterNavn || "Anonym",
      melding: melding || null,
      tileType: tileType || "hilsen",
      bildeUrl: normalizeBildeUrl(bildeUrl),
      bildetekst: bildetekst || null,
      tileIllustrasjon: tileIllustrasjon || null,
      opprettetVed: new Date().toISOString(),
    };

    await dbSet(`tile:${tileId}`, tile);
    res.json(tile);
  } catch (err) {
    req.log.error({ err }, "Feil ved legging til tile");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// PUT /api/tavler/:slug/tiles/:tileId - oppdater tile
router.put("/tavler/:slug/tiles/:tileId", async (req, res) => {
  try {
    const { slug, tileId } = req.params;
    const existing = await dbGet(`tile:${tileId}`);
    if (!existing || existing.boardSlug !== slug) {
      res.status(404).json({ error: "Tile ikke funnet" });
      return;
    }

    const { melding, bildeUrl, bidragsyterNavn } = req.body;
    const updated = {
      ...existing,
      melding: melding !== undefined ? (melding || null) : existing.melding,
      bildeUrl: bildeUrl !== undefined ? normalizeBildeUrl(bildeUrl) : existing.bildeUrl,
      bidragsyterNavn: bidragsyterNavn !== undefined ? (bidragsyterNavn || existing.bidragsyterNavn) : existing.bidragsyterNavn,
    };

    await dbSet(`tile:${tileId}`, updated);
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Feil ved oppdatering av tile");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// DELETE /api/tavler/:slug/tiles/:tileId - slett tile
router.delete("/tavler/:slug/tiles/:tileId", async (req, res) => {
  try {
    const { slug, tileId } = req.params;
    const existing = await dbGet(`tile:${tileId}`);
    if (!existing || existing.boardSlug !== slug) {
      res.status(404).json({ error: "Tile ikke funnet" });
      return;
    }

    await db.delete(`tile:${tileId}`);
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Feil ved sletting av tile");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// PATCH /api/tavler/:slug/info - oppdater navn, alder, åpningslinje
router.patch("/tavler/:slug/info", async (req, res) => {
  try {
    const board = await dbGet(`board:${req.params.slug}`);
    if (!board) {
      res.status(404).json({ error: "Tavle ikke funnet" });
      return;
    }
    const { pasientNavn, alder, åpningslinje } = req.body;
    const updated = {
      ...board,
      pasientNavn: pasientNavn || board.pasientNavn,
      alder: alder !== undefined ? (alder === "" || alder === null ? null : Number(alder)) : board.alder,
      åpningslinje: åpningslinje !== undefined ? (åpningslinje || null) : board.åpningslinje,
    };
    await dbSet(`board:${req.params.slug}`, updated);
    res.json({ ok: true, board: updated });
  } catch (err) {
    req.log.error({ err }, "Feil ved oppdatering av board info");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// DELETE /api/tavler/:slug - slett tavle og alle tiles
router.delete("/tavler/:slug", async (req, res) => {
  try {
    const board = await dbGet(`board:${req.params.slug}`);
    if (!board) {
      res.status(404).json({ error: "Tavle ikke funnet" });
      return;
    }
    const tileKeys = await dbList(`tile:${req.params.slug}:`);
    await Promise.all(tileKeys.map((key: string) => db.delete(key)));
    await db.delete(`board:${req.params.slug}`);
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Feil ved sletting av tavle");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// PATCH /api/tavler/:slug/intro - oppdater intro foto for tavle
router.patch("/tavler/:slug/intro", async (req, res) => {
  try {
    const board = await dbGet(`board:${req.params.slug}`);
    if (!board) {
      res.status(404).json({ error: "Tavle ikke funnet" });
      return;
    }
    const { introFotoUrl, splash_message } = req.body;
    const updated = {
      ...board,
      introFotoUrl: introFotoUrl !== undefined
        ? (introFotoUrl ? normalizeBildeUrl(introFotoUrl) : null)
        : (board.introFotoUrl ?? null),
      splash_message: splash_message !== undefined
        ? (splash_message || null)
        : (board.splash_message ?? null),
    };
    await dbSet(`board:${req.params.slug}`, updated);
    res.json({ ok: true, introFotoUrl: updated.introFotoUrl, splash_message: updated.splash_message });
  } catch (err) {
    req.log.error({ err }, "Feil ved oppdatering av intro foto");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// PATCH /api/tavler/:slug/banner - oppdater banner for tavle
router.patch("/tavler/:slug/banner", async (req, res) => {
  try {
    const board = await dbGet(`board:${req.params.slug}`);
    if (!board) {
      res.status(404).json({ error: "Tavle ikke funnet" });
      return;
    }
    const { banner_theme, banner_custom_url } = req.body;
    const validThemes = ["navy", "rose", "sky", "cream", "pink", "green", "healing", "strength", "comfort", "custom"];
    const updated = {
      ...board,
      banner_theme: validThemes.includes(banner_theme) ? banner_theme : board.banner_theme,
      banner_custom_url: banner_custom_url !== undefined
        ? (banner_custom_url ? normalizeBildeUrl(banner_custom_url) : null)
        : board.banner_custom_url,
    };
    await dbSet(`board:${req.params.slug}`, updated);
    res.json({ ok: true, banner_theme: updated.banner_theme, banner_custom_url: updated.banner_custom_url });
  } catch (err) {
    req.log.error({ err }, "Feil ved oppdatering av banner");
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// POST /api/setningsstarter - AI-hjelp for å finne ord
router.post("/setningsstarter", async (req, res) => {
  const { tileType, pasientNavn } = req.body;
  const startere = [
    "I am sending you all my strength 💛",
    "Whenever you need me I will. 💐",
    "You are stronger than you know because. 💪🏾",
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
    const data = (await response.json()) as { content: { text: string }[] };
    res.json({ starter: data.content[0].text.trim() });
  } catch (err) {
    req.log.error({ err }, "Feil ved setningsstarter");
    const random = startere[Math.floor(Math.random() * startere.length)];
    res.json({ starter: random });
  }
});

// GET /api/admin/boards — password protected
router.get("/admin/boards", async (req, res) => {
  const secret = process.env.ADMIN_SECRET;
  const auth = req.headers.authorization;
  if (!secret || auth !== `Bearer ${secret}`) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const boardKeys = await dbList("board:");
    const boards = await Promise.all(
      boardKeys.map(async (key: string) => {
        const board = await dbGet(key);
        if (!board) return null;
        const tileKeys = await dbList(`tile:${board.slug}:`);
        return { ...board, tileCount: tileKeys.length };
      })
    );
    const sorted = boards
      .filter(Boolean)
      .sort((a: any, b: any) =>
        new Date(b.opprettetVed).getTime() - new Date(a.opprettetVed).getTime()
      );
    res.json(sorted);
  } catch (err) {
    req.log.error({ err }, "Error fetching admin boards");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
