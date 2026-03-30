import { useState, useEffect, useRef } from "react";
import { useRoute, Link } from "wouter";
import { useGetTavle } from "@/hooks/use-bursdag";
import { useIsMobile } from "@/hooks/use-mobile";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { getAssetUrl } from "@/lib/utils";
import { Illustrasjon } from "@/lib/illustrations";
import { Plus, X, LayoutGrid } from "lucide-react";
import type { Tile } from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";

const TILE_ROTATIONS = [-1.5, 0.8, -0.5, 1.8, -1.2];

export default function BoardView() {
  const [, params] = useRoute("/tavle/:slug");
  const slug = params?.slug;
  const isMobile = useIsMobile();
  const { data: board, isLoading, isError, error } = useGetTavle(slug || "", {
    query: { enabled: !!slug, refetchInterval: 10000, queryKey: getGetTavleQueryKey(slug || "") }
  });
  const [mode, setMode] = useState<"scroll" | "slideshow">("scroll");

  if (isError) {
    const status = error && typeof error === "object" && "status" in error
      ? (error as { status: number }).status
      : 0;
    if (status === 404) {
      return <NotFound />;
    }
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-center px-6">
        <div>
          <p className="text-lg font-display text-foreground mb-2">Noe gikk galt</p>
          <p className="text-muted-foreground font-sans text-sm">Prøv igjen senere.</p>
        </div>
      </div>
    );
  }

  if (isLoading || !board) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </div>
    );
  }

  const hasTiles = board.tiles && board.tiles.length > 0;

  return (
    <div className="min-h-screen bg-background relative selection:bg-primary/20">
      <AnimatePresence mode="wait">
        {mode === "scroll" ? (
          <motion.div key="scroll" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="pb-32">
            <BoardHeader board={board} />
            <div className="max-w-6xl mx-auto px-3 sm:px-8 mt-8">
              {hasTiles ? (
                <>
                  {/* Desktop toggle (hidden on mobile) */}
                  <div className="hidden sm:flex justify-end mb-4">
                    <div className="flex items-center bg-white/70 backdrop-blur-sm rounded-full p-1 border border-white/60 shadow-sm">
                      <span className="px-4 py-1.5 rounded-full text-sm font-sans bg-primary text-white shadow-sm">Bla</span>
                      <button onClick={() => setMode("slideshow")} className="px-4 py-1.5 rounded-full text-sm font-sans text-muted-foreground hover:text-foreground transition-colors">Slideshow</button>
                    </div>
                  </div>
                  {/* Mobile slideshow button (hidden on desktop) */}
                  <div className="flex sm:hidden justify-center mb-5">
                    <button onClick={() => setMode("slideshow")} className="text-[#8B6B5E]/60 hover:text-[#8B6B5E]/90 transition-colors" style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "14px" }}>
                      Se som slideshow ▶
                    </button>
                  </div>
                  <div className="masonry-grid">
                    {board.tiles.map((tile, i) => (
                      <motion.div key={tile.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: i * 0.08, ease: "easeOut" }} className="masonry-item">
                        <TileComponent tile={tile} />
                      </motion.div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState slug={slug!} name={board.pasientNavn} />
              )}
            </div>
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
              <Link href={`/tavle/${slug}/bidra`}>
                <Button size="sm" className="rounded-full px-6 shadow-warm-lg h-11">
                  <Plus className="w-4 h-4 mr-2" /> Legg til hilsen
                </Button>
              </Link>
            </div>
          </motion.div>
        ) : isMobile ? (
          <MobileSlideshowMode key="slideshow-mobile" board={board} onClose={() => setMode("scroll")} />
        ) : (
          <DesktopSlideshowMode key="slideshow-desktop" board={board} onClose={() => setMode("scroll")} />
        )}
      </AnimatePresence>
    </div>
  );
}

function getAge(bursdagDato: string | null | undefined): number | null {
  if (!bursdagDato) return null;
  const bday = new Date(bursdagDato);
  if (isNaN(bday.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - bday.getFullYear();
  const m = today.getMonth() - bday.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < bday.getDate())) age--;
  return age > 0 ? age : null;
}

function BotanicalLeaf({ mirrored = false }: { mirrored?: boolean }) {
  const petal = "M 0 0 C -8 -18 -8 -52 0 -76 C 8 -52 8 -18 0 0";
  return (
    <svg
      width="120"
      height="120"
      viewBox="-60 -100 120 105"
      style={{ overflow: "visible", display: "block", transform: mirrored ? "scaleX(-1)" : undefined }}
    >
      <path d={petal} fill="#C4896A" transform="rotate(-48) scale(1)"    opacity="0.75" />
      <path d={petal} fill="#D4A898" transform="rotate(-30) scale(1.18)" opacity="0.88" />
      <path d={petal} fill="#C4896A" transform="rotate(-12) scale(1.25)" opacity="0.82" />
      <path d={petal} fill="#D4A898" transform="rotate(6)  scale(1.15)" opacity="0.88" />
      <path d={petal} fill="#C4896A" transform="rotate(22) scale(1.0)"   opacity="0.72" />
    </svg>
  );
}

function BoardHeader({ board }: { board: any }) {
  const age = getAge(board.bursdagDato);
  const nameLabel = age !== null ? `${board.pasientNavn} ${age} år` : board.pasientNavn;

  return (
    <div className="pt-12 pb-8 text-center px-4 relative flex flex-col items-center">
      {/* Soft glow */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 opacity-50 pointer-events-none">
        <div className="absolute top-[-50%] left-[20%] w-[60%] h-[150%] rounded-full bg-warm-champagne/40 blur-[120px]" />
      </div>

      {/* Circle + leaves composition */}
      <div
        className="relative flex items-end justify-center"
        style={{ width: "clamp(280px, 50vw, 340px)", height: "clamp(180px, 28vw, 220px)" }}
      >
        {/* Left botanical leaf */}
        <div style={{ position: "absolute", left: 0, bottom: 0, zIndex: 4 }}>
          <BotanicalLeaf />
        </div>

        {/* Circle photo */}
        <div
          className="rounded-full border-4 border-white overflow-hidden bg-card flex-shrink-0"
          style={{
            width: "clamp(160px, 22vw, 200px)",
            height: "clamp(160px, 22vw, 200px)",
            boxShadow: "0 8px 32px rgba(90,55,35,0.18), 0 2px 8px rgba(90,55,35,0.10)",
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            top: 0,
            zIndex: 10,
          }}
        >
          {board.bildeUrl ? (
            <img src={board.bildeUrl} alt={board.pasientNavn} className="w-full h-full object-cover" />
          ) : (
            <img src={getAssetUrl("images/wreath.png")} alt="Wreath" className="w-full h-full object-cover opacity-80 p-2" />
          )}
        </div>

        {/* Right botanical leaf */}
        <div style={{ position: "absolute", right: 0, bottom: 0, zIndex: 4 }}>
          <BotanicalLeaf mirrored />
        </div>
      </div>

      {/* Name badge — pill with cream background */}
      <div
        style={{
          marginTop: "10px",
          background: "#FFF3E0",
          borderRadius: "32px",
          padding: "8px 28px",
          display: "inline-block",
          position: "relative",
          zIndex: 20,
        }}
      >
        <span
          style={{
            fontFamily: "'Playfair Display', serif",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: "clamp(26px, 5vw, 42px)",
            color: "#C4896A",
            whiteSpace: "nowrap",
          }}
        >
          {nameLabel}
        </span>
      </div>

      {board.åpningslinje && (
        <p className="font-sans italic text-base text-muted-foreground max-w-lg mx-auto leading-relaxed mt-4">
          "{board.åpningslinje}"
        </p>
      )}
    </div>
  );
}

function EmptyState({ slug, name }: { slug: string; name: string }) {
  return (
    <div className="text-center py-16 bg-card rounded-3xl border border-white border-dashed shadow-warm-sm">
      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-6 opacity-50">
        <LayoutGrid className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-2xl font-display mb-2">Tavlen er helt fersk</h3>
      <p className="text-muted-foreground mb-8">Vær den første til å skrive en hilsen til {name}.</p>
      <Link href={`/tavle/${slug}/bidra`}><Button>Skriv den første hilsenen</Button></Link>
    </div>
  );
}

const MAX_SENTENCES = 5;

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])(\s+|(?=[A-ZÆØÅ]))/)
    .map(s => s.trim())
    .filter(Boolean);
}

function TileMessage({ melding, fontSize = "15px", lineHeight }: { melding: string; fontSize?: string; lineHeight?: string }) {
  const [expanded, setExpanded] = useState(false);
  const sentences = splitSentences(melding);
  const needsToggle = sentences.length > MAX_SENTENCES;
  const displayed = needsToggle && !expanded
    ? sentences.slice(0, MAX_SENTENCES).join(" ")
    : melding;

  return (
    <div className="w-full">
      <p
        className="text-center"
        style={{
          fontFamily: "'Caveat', cursive",
          fontSize,
          color: "#3D3530",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          lineHeight: lineHeight ?? "1.375",
          ...(expanded ? { maxHeight: "160px", overflowY: "auto" } : {}),
        }}
      >
        {displayed}
      </p>
      {needsToggle && (
        <button
          onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}
          className="flex items-center gap-1 mx-auto mt-1"
          style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "11px", color: "#C4955A", textDecoration: "underline", textUnderlineOffset: "2px" }}
        >
          {expanded ? "Vis mindre" : "Les mer"}
          <span style={{ display: "inline-block", transform: expanded ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.25s ease", lineHeight: 1 }}>
            &#8964;
          </span>
        </button>
      )}
    </div>
  );
}

function deterministicHash(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

function TextTileComponent({ tile }: { tile: Tile }) {
  const hash = deterministicHash(tile.id ?? "x");
  const rotation = -2 + (hash % 400) / 100;
  const decorType = hash % 3;
  const colorAlt = (hash >> 4) % 2;
  const decorColor = colorAlt === 0 ? "#D4A5A0" : "#8FAF8C";

  const HeartDecor = () => (
    <svg width="16" height="16" viewBox="0 0 18 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 14.5C9 14.5 1 9 1 4.5C1 2.5 2.5 1 4.5 1C6 1 7.5 2 9 3.5C10.5 2 12 1 13.5 1C15.5 1 17 2.5 17 4.5C17 9 9 14.5 9 14.5Z" fill={decorColor} opacity="0.85" />
    </svg>
  );

  const LeafDecor = () => (
    <svg width="16" height="16" viewBox="0 0 16 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 19C8 19 1 13 1 7C1 3.5 4 1 8 1C12 1 15 3.5 15 7C15 13 8 19 8 19Z" fill={decorColor} opacity="0.8" />
      <line x1="8" y1="1" x2="8" y2="19" stroke={decorColor} strokeWidth="1" opacity="0.5" />
    </svg>
  );

  const SymbolDecor = () => (
    <span style={{ color: decorColor, fontSize: "16px", opacity: 0.85 }}>♡ ♡</span>
  );

  const decorators = [HeartDecor, LeafDecor, SymbolDecor];
  const Decor = decorators[decorType];

  return (
    <div style={{ width: "100%", transform: `rotate(${rotation}deg)`, padding: "12px 8px 8px 8px", textAlign: "center" }}>
      <div style={{ marginBottom: "6px" }}>
        <Decor />
      </div>
      {tile.melding && <TileMessage melding={tile.melding} fontSize="22px" lineHeight="1.5" />}
      <div style={{ marginTop: "10px" }}>
        <svg width="80" height="8" viewBox="0 0 80 8" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", margin: "0 auto 4px auto", opacity: 0.5 }}>
          <path d="M2 4 Q12 1 22 4 Q32 7 42 4 Q52 1 62 4 Q72 7 78 4" stroke="#8B7355" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
        <p style={{ fontFamily: "'Caveat', cursive", fontSize: "16px", color: "#8B7355", lineHeight: 1.4 }}>
          {tile.bidragsyterNavn}
        </p>
      </div>
    </div>
  );
}

function TileComponent({ tile }: { tile: Tile }) {
  if (!tile.bildeUrl) {
    return <TextTileComponent tile={tile} />;
  }
  return (
    <div style={{ background: "white", padding: "10px 10px 52px 10px", borderRadius: "2px", transform: "rotate(var(--tile-rotate, 0deg))", boxShadow: "3px 6px 18px rgba(90,55,35,0.14), 0 2px 5px rgba(90,55,35,0.07)" }}>
      <div className="w-full overflow-hidden" style={{ aspectRatio: "1 / 1", background: "#F5EDE4" }}>
        <img src={tile.bildeUrl} alt="Minne" className="w-full h-full object-cover" />
      </div>
      <div className="flex flex-col items-center justify-center pt-2">
        {tile.melding && <TileMessage melding={tile.melding} fontSize="15px" />}
        <p className="mt-1 text-center" style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "11px", color: "#8B6B5E", opacity: 0.7 }}>
          — {tile.bidragsyterNavn}
        </p>
      </div>
    </div>
  );
}

/* ─── Mobile Slideshow ─────────────────────────────────────────── */

function MobileSlideshowMode({ board, onClose }: { board: any; onClose: () => void }) {
  const tiles: Tile[] = board.tiles || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const isOutro = currentIndex >= tiles.length;
  const currentTile = !isOutro ? tiles[currentIndex] : null;
  const tileRotation = TILE_ROTATIONS[currentIndex % TILE_ROTATIONS.length];

  useEffect(() => {
    if (paused || isOutro) return;
    const timer = setTimeout(() => setCurrentIndex(i => i + 1), 4000);
    return () => clearTimeout(timer);
  }, [currentIndex, paused, isOutro]);

  const goNext = () => setCurrentIndex(i => Math.min(i + 1, tiles.length));
  const goPrev = () => setCurrentIndex(i => Math.max(i - 1, 0));

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    setPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      if (dx < -40) goNext();
      else if (dx > 40) goPrev();
    }
    touchStartX.current = null;
    setPaused(false);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}
      className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center overflow-hidden select-none"
      onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}
    >
      <button onClick={onClose} className="absolute top-5 right-5 z-50 w-9 h-9 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-sm shadow-sm">
        <X className="w-4 h-4 text-foreground/70" />
      </button>

      <AnimatePresence mode="wait">
        {isOutro ? (
          <motion.div key="outro" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease: "easeInOut" }} className="text-center px-8">
            <h2 className="text-4xl font-display italic leading-tight text-foreground">
              {board.pasientNavn}. <br />Gratulerer med dagen. <br />
              <span className="text-primary not-italic mt-4 block text-3xl">Denne er til deg.</span>
            </h2>
            <div className="mt-10">
              <Button onClick={onClose} size="lg" variant="outline" className="rounded-full bg-transparent">Lukk slideshow</Button>
            </div>
          </motion.div>
        ) : currentTile ? (
          <motion.div key={currentTile.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.4, ease: "easeInOut" }}
            className="flex flex-col items-center px-8 w-full"
          >
            {/* Name above polaroid */}
            <p className="mb-3 text-[#3D3530]/80" style={{ fontFamily: "'Caveat', cursive", fontSize: "22px" }}>
              {currentTile.bidragsyterNavn}
            </p>

            {/* Polaroid with rotation + washi tape */}
            <div className="relative" style={{ transform: `rotate(${tileRotation}deg)`, maxWidth: "280px", width: "100%" }}>
              {/* Washi tape */}
              <div className="absolute z-10" style={{ top: "-10px", right: "20px", transform: "rotate(-2deg)" }}>
                <div style={{ width: "44px", height: "26px", background: "#C4955A", opacity: 0.85, borderRadius: "2px", display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "2px", padding: "3px" }}>
                  {Array.from({ length: 6 }).map((_, i) => <span key={i} style={{ fontSize: "7px", lineHeight: 1, color: "white" }}>♥</span>)}
                </div>
              </div>

              {/* Polaroid frame */}
              <div style={{ background: "white", padding: "14px 14px 64px 14px", borderRadius: "2px", boxShadow: "5px 10px 32px rgba(90,55,35,0.2)" }}>
                <div className="w-full overflow-hidden" style={{ aspectRatio: "1 / 1", background: "#F5EDE4" }}>
                  {currentTile.bildeUrl ? (
                    <img src={currentTile.bildeUrl} alt="Minne" className="w-full h-full object-cover" />
                  ) : (
                    <Illustrasjon navn={(currentTile as any).tileIllustrasjon} className="w-full h-full" />
                  )}
                </div>
                <div className="flex flex-col items-center justify-center pt-3">
                  {currentTile.melding && (
                    <p className="text-center leading-snug" style={{ fontFamily: "'Caveat', cursive", fontSize: "17px", color: "#3D3530" }}>
                      {currentTile.melding}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Progress dots */}
      {!isOutro && (
        <div className="absolute bottom-10 flex gap-2 items-center">
          {tiles.map((_, i) => (
            <button key={i} onClick={() => setCurrentIndex(i)}
              style={{ width: i === currentIndex ? 10 : 7, height: i === currentIndex ? 10 : 7, borderRadius: "50%", background: i === currentIndex ? "#D4A5A0" : "#C4A882", opacity: i === currentIndex ? 1 : 0.4, transition: "all 0.3s ease" }}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}

/* ─── Desktop Slideshow ────────────────────────────────────────── */

function DesktopSlideshowMode({ board, onClose }: { board: any; onClose: () => void }) {
  const tiles: Tile[] = board.tiles || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const totalSlides = tiles.length + 1;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex(prev => {
        if (prev >= totalSlides - 1) { clearInterval(timer); return prev; }
        return prev + 1;
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [totalSlides]);

  const progress = ((currentIndex + 1) / totalSlides) * 100;
  const isOutro = currentIndex === totalSlides - 1;
  const currentTile = !isOutro ? tiles[currentIndex] : null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease: "easeInOut" }}
      className="fixed inset-0 z-50 bg-background flex items-center justify-center overflow-hidden"
    >
      <div className="absolute top-0 left-0 w-full h-1.5 bg-muted z-50">
        <motion.div className="h-full bg-primary" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.8, ease: "linear" }} />
      </div>
      <button onClick={onClose} className="absolute top-6 right-6 z-50 w-10 h-10 flex items-center justify-center rounded-full bg-white/50 backdrop-blur-md hover:bg-white shadow-sm">
        <X className="w-5 h-5" />
      </button>
      <AnimatePresence mode="wait">
        {isOutro ? (
          <motion.div key="outro" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.5, ease: "easeInOut" }} className="text-center px-8 max-w-4xl">
            <h2 className="text-5xl sm:text-7xl font-display italic leading-tight text-foreground">
              {board.pasientNavn}. <br />Gratulerer med dagen. <br />
              <span className="text-primary not-italic mt-6 block text-4xl sm:text-6xl">Denne er til deg.</span>
            </h2>
            <div className="mt-16">
              <Button onClick={onClose} size="lg" variant="outline" className="rounded-full bg-transparent">Lukk slideshow</Button>
            </div>
          </motion.div>
        ) : currentTile ? (
          <motion.div key={currentTile.id} initial={{ opacity: 0, filter: "blur(10px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(10px)", position: "absolute" }} transition={{ duration: 1.2, ease: "easeInOut" }} className="w-full max-w-3xl px-6">
            <div className="mx-auto shadow-warm-xl" style={{ background: "white", padding: "20px 20px 80px 20px", borderRadius: "2px", maxWidth: "380px", boxShadow: "6px 12px 40px rgba(90,55,35,0.2)" }}>
              <div className="w-full overflow-hidden" style={{ aspectRatio: "1 / 1", background: "#F5EDE4" }}>
                {currentTile.bildeUrl ? (
                  <img src={currentTile.bildeUrl} alt="Minne" className="w-full h-full object-cover" />
                ) : (
                  <Illustrasjon navn={(currentTile as any).tileIllustrasjon} className="w-full h-full" />
                )}
              </div>
              <div className="flex flex-col items-center justify-center pt-4">
                {currentTile.melding && (
                  <p className="text-center leading-snug" style={{ fontFamily: "'Caveat', cursive", fontSize: "22px", color: "#3D3530" }}>{currentTile.melding}</p>
                )}
                <p className="mt-3 text-center" style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "14px", color: "#8B6B5E", opacity: 0.75 }}>— {currentTile.bidragsyterNavn}</p>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
