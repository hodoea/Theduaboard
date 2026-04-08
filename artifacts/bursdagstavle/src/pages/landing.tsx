import { useState, useEffect } from "react";
import { Link } from "wouter";
import { getAssetUrl } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Heart, ExternalLink } from "lucide-react";

const WARM = "#5A3723";
const MUTED = "#8B6B5E";
const ACCENT = "#C4896A";
const CREAM_BG = "#F5EFE6";

const TILE_ROTATIONS = [-1.5, 0.8, -0.5, 1.8, -1.2];

type DemoTileType = {
  id: string;
  type: "text" | "photo";
  contributor: string;
  message: string;
  caption?: string;
  rotation: number;
  photo?: string;
};

const DEMO_TILES: DemoTileType[] = [
  {
    id: "t1",
    type: "text",
    contributor: "Sarah",
    message:
      "I am sending you all my strength and love today. You are not alone in this — not even for a moment. 💛",
    rotation: TILE_ROTATIONS[0],
  },
  {
    id: "t2",
    type: "photo",
    contributor: "James",
    message:
      "Remember that trip three summers ago? You were glowing. That's the real you, and she's still in there. 🌻",
    caption: "Always my brightest memory of you.",
    rotation: TILE_ROTATIONS[1],
    photo: "images/banner-healing.png",
  },
  {
    id: "t3",
    type: "text",
    contributor: "Priya",
    message:
      "You have carried so much with such quiet grace. I see you. I'm proud of you every single day. 💐",
    rotation: TILE_ROTATIONS[2],
  },
  {
    id: "t4",
    type: "photo",
    contributor: "Oliver",
    message:
      "Sending you a piece of our shared world today. Whenever you're ready, we'll all be here waiting. 🌿",
    caption: "The walk we always said we'd take together.",
    rotation: TILE_ROTATIONS[3],
    photo: "images/banner-strength.png",
  },
  {
    id: "t5",
    type: "text",
    contributor: "Emma",
    message:
      "You are stronger than you know. We are all here, holding you so gently in our hearts. 💪🏾",
    rotation: TILE_ROTATIONS[4],
  },
];

export default function Landing() {
  const [showSlideshow, setShowSlideshow] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const openSlideshow = () => {
    setSlideIndex(0);
    setShowSlideshow(true);
  };

  return (
    <div style={{ fontFamily: "'Lora', serif", background: "#FAF8F5", minHeight: "100vh" }}>

      {/* ── Hero ───────────────────────────────────────── */}
      <section style={{ textAlign: "center", padding: "80px 24px 64px", maxWidth: 640, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <div style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            background: "#FDF8F3",
            border: "1.5px solid rgba(196,137,106,0.25)",
            boxShadow: "0 4px 16px rgba(90,55,35,0.10)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}>
            <Heart size={24} color={ACCENT} strokeWidth={1.5} />
          </div>
        </div>
        <p style={{
          fontFamily: "'Lora', serif",
          fontStyle: "italic",
          fontSize: 13,
          color: MUTED,
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          marginBottom: 28,
          opacity: 0.8,
        }}>
          Careboard
        </p>
        <h1 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: "clamp(42px, 7vw, 72px)",
          color: WARM,
          lineHeight: 1.15,
          marginBottom: 28,
        }}>
          Love,{" "}
          <span style={{ fontStyle: "italic", color: ACCENT }}>gathered.</span>
        </h1>
        <p style={{ fontSize: 18, color: MUTED, lineHeight: 1.8, maxWidth: 520, margin: "0 auto 40px" }}>
          One calm, private place where everyone's love gathers. Messages. Prayers. Photos from
          better times. The patient opens it whenever they have the energy — and feels everyone
          who loves them, all at once.
        </p>
        <Link
          href="/opprett"
          style={{
            display: "inline-block",
            background: ACCENT,
            color: "#fff",
            borderRadius: 50,
            padding: "16px 40px",
            fontFamily: "'Lora', serif",
            fontSize: 16,
            textDecoration: "none",
            boxShadow: "0 4px 24px rgba(196,137,106,0.35)",
            letterSpacing: "0.01em",
          }}
        >
          Create a Careboard
        </Link>
      </section>

      {/* ── Demoboard ──────────────────────────────────── */}
      <section style={{ background: CREAM_BG, padding: "72px 24px 80px" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <p style={{
            fontFamily: "'Lora', serif",
            fontStyle: "italic",
            fontSize: 13,
            color: MUTED,
            marginBottom: 10,
          }}>
            See it for yourself
          </p>
          <h2 style={{
            fontFamily: "'Playfair Display', serif",
            fontStyle: "italic",
            fontSize: "clamp(24px, 5vw, 38px)",
            color: WARM,
            marginBottom: 12,
            lineHeight: 1.15,
          }}>
            Demoboard
          </h2>
          <p style={{ fontSize: 14, color: MUTED, fontStyle: "italic", maxWidth: 360, margin: "0 auto" }}>
            Scroll through. Feel what it's like.
          </p>
        </div>

        {/* Desktop — Mac chrome frame (≥768px) */}
        <div className="hidden md:block" style={{ maxWidth: 860, margin: "0 auto" }}>
          <div style={{
            background: "#1D1D1F",
            borderRadius: 12,
            padding: 12,
            boxShadow: "0 24px 64px rgba(20,10,5,0.38), 0 4px 16px rgba(20,10,5,0.18)",
          }}>
            {/* Browser chrome bar */}
            <div style={{
              height: 32,
              background: "#F0EDE8",
              borderRadius: "6px 6px 0 0",
              display: "flex",
              alignItems: "center",
              paddingLeft: 10,
              gap: 6,
              position: "relative",
            }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#FF5F57", flexShrink: 0 }} />
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#FEBC2E", flexShrink: 0 }} />
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#28C840", flexShrink: 0 }} />
              <div style={{
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                background: "#fff",
                borderRadius: 20,
                padding: "2px 16px",
                minWidth: 240,
                textAlign: "center",
              }}>
                <span style={{
                  fontFamily: "'Lora', serif",
                  fontSize: 12,
                  color: MUTED,
                  opacity: 0.7,
                  whiteSpace: "nowrap",
                }}>
                  careboard.app/board/marie
                </span>
              </div>
            </div>

            {/* Screen area */}
            <div style={{
              background: "#fff",
              borderRadius: "0 0 4px 4px",
              overflow: "hidden",
              maxHeight: 520,
              overflowY: "auto",
            }}>
              <DemoBoard onSlideshow={openSlideshow} />
            </div>
          </div>

          {/* Stand */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ width: 120, height: 20, background: "#1D1D1F" }} />
            <div style={{ width: 180, height: 8, background: "#1D1D1F", borderRadius: "0 0 90px 90px" }} />
          </div>
        </div>

        {/* Mobile — no frame */}
        <div className="md:hidden" style={{ maxWidth: 390, margin: "0 auto" }}>
          <DemoBoard onSlideshow={openSlideshow} />
        </div>

        {/* After demo — CTA */}
        <div style={{ textAlign: "center", maxWidth: 340, margin: "48px auto 0" }}>
          <Link
            href="/opprett"
            style={{
              display: "inline-block",
              background: ACCENT,
              color: "#fff",
              borderRadius: 50,
              padding: "16px 38px",
              fontFamily: "'Lora', serif",
              fontSize: 16,
              textDecoration: "none",
              boxShadow: "0 4px 24px rgba(196,137,106,0.35)",
              letterSpacing: "0.01em",
            }}
          >
            Create a Careboard
          </Link>
        </div>
      </section>

      {/* ── Body copy ──────────────────────────────────── */}
      <section style={{ background: "#FAF8F5", padding: "80px 24px" }}>
        <div style={{ maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 28 }}>
          <p style={{ fontSize: 16, color: "#6B5048", lineHeight: 1.85 }}>
            Because when someone is going through something hard — they need to know that a specific
            human being stopped everything. Someone who has history with them. Who has laughed with
            them. Who has shown up for them before.
          </p>
          <p style={{ fontSize: 16, color: "#6B5048", lineHeight: 1.85 }}>
            Someone who looked through their camera roll, found a photo from a holiday three summers
            ago, and wrote something from the heart just for them.
          </p>
          <div style={{ height: 1, background: "rgba(196,137,106,0.20)", margin: "8px 0" }} />
          <p style={{ fontSize: 16, color: MUTED, lineHeight: 1.85, fontStyle: "italic" }}>
            That kind of love does not get lost in a group chat. It does not disappear after 24
            hours. It does not get buried under notifications.
          </p>
          <p style={{ fontSize: 16, color: "#5A3723", lineHeight: 1.85, fontWeight: 500 }}>
            It lives on the board. Waiting. Warm. Ready to open whenever they have the energy.
          </p>
          <div style={{
            borderLeft: "2px solid #C4896A",
            paddingLeft: 24,
            paddingTop: 4,
            paddingBottom: 4,
            marginTop: 8,
          }}>
            <p style={{ fontSize: 17, color: MUTED, lineHeight: 1.9, fontStyle: "italic" }}>
              Just like plants need sunlight to grow — people need love to heal. Careboard is where
              that love is gathered and shared in one beautiful collage for your loved one.
            </p>
          </div>
        </div>
      </section>

      {/* ── The science behind it ──────────────────────── */}
      <section style={{ background: CREAM_BG, padding: "72px 24px" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <p style={{
            fontFamily: "'Lora', serif",
            fontSize: 11,
            color: ACCENT,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            marginBottom: 10,
          }}>
            The science behind it
          </p>
          <p style={{
            fontFamily: "'Playfair Display', serif",
            fontStyle: "italic",
            fontSize: "clamp(20px, 4vw, 28px)",
            color: WARM,
            marginBottom: 28,
            lineHeight: 1.25,
          }}>
            Research is clear on this.
          </p>
          <p style={{ fontSize: 16, color: MUTED, lineHeight: 1.85 }}>
            A meta-analysis of 104 studies found that patients with higher levels of perceived
            social support had significantly lower mortality rates. Women with breast cancer who
            had strong social networks were twice as likely to survive.
          </p>
        </div>
      </section>

      {/* ── Free + Donation ────────────────────────────── */}
      <section style={{ background: "#FAF8F5", padding: "80px 24px 96px" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          <p style={{
            fontFamily: "'Playfair Display', serif",
            fontStyle: "italic",
            fontSize: "clamp(26px, 5vw, 40px)",
            color: WARM,
            lineHeight: 1.2,
            marginBottom: 20,
          }}>
            Careboard is free.{" "}
            <span style={{ color: ACCENT }}>It always will be.</span>
          </p>
          <p style={{ fontSize: 16, color: MUTED, lineHeight: 1.85, marginBottom: 12 }}>
            Sharing love and support should never have a paywall.
          </p>
          <p style={{ fontSize: 16, color: MUTED, lineHeight: 1.85, marginBottom: 40 }}>
            If Careboard helped someone you love feel less alone — and you want to do something
            with that feeling — consider making a small donation to one of these organisations.
            They support people going through exactly what Careboard was built for.
          </p>
          <p style={{
            fontFamily: "'Lora', serif",
            fontStyle: "italic",
            fontSize: 13,
            color: MUTED,
            opacity: 0.7,
            marginBottom: 16,
          }}>
            Every donation goes directly to them. Careboard takes nothing.
          </p>

          {/* Donation card */}
          <a
            href="https://www.cancerresearchuk.org/get-involved/donate"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "#fff",
              border: "1px solid rgba(196,137,106,0.20)",
              borderRadius: 14,
              padding: "20px 24px",
              textDecoration: "none",
              boxShadow: "0 2px 16px rgba(90,55,35,0.07)",
              gap: 16,
            }}
          >
            <div>
              <p style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 16,
                color: WARM,
                marginBottom: 4,
                fontStyle: "italic",
              }}>
                Cancer Research UK
              </p>
              <p style={{
                fontFamily: "'Lora', serif",
                fontSize: 13,
                color: MUTED,
                opacity: 0.75,
              }}>
                cancerresearchuk.org
              </p>
            </div>
            <ExternalLink size={18} color={ACCENT} strokeWidth={1.5} style={{ flexShrink: 0 }} />
          </a>
        </div>
      </section>

      {/* ── Slideshow overlay ──────────────────────────── */}
      <AnimatePresence>
        {showSlideshow && (
          <DemoSlideshow
            tiles={DEMO_TILES}
            index={slideIndex}
            onNext={() => setSlideIndex((i) => Math.min(i + 1, DEMO_TILES.length))}
            onPrev={() => setSlideIndex((i) => Math.max(i - 1, 0))}
            onClose={() => setShowSlideshow(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── DemoBoard ──────────────────────────────────────────────────── */

function DemoBoard({ onSlideshow }: { onSlideshow: () => void }) {
  const col1 = DEMO_TILES.filter((_, i) => i % 2 === 0);
  const col2 = DEMO_TILES.filter((_, i) => i % 2 === 1);

  return (
    <div style={{
      background: "#FAF8F5",
      borderRadius: 20,
      boxShadow: "0 4px 32px rgba(90,55,35,0.10)",
      overflow: "hidden",
      position: "relative",
      minHeight: 520,
    }}>
      {/* Example label */}
      <div style={{
        position: "absolute",
        top: 12,
        left: 12,
        zIndex: 20,
        background: "rgba(255,252,248,0.92)",
        borderRadius: 10,
        padding: "4px 10px",
        boxShadow: "0 1px 6px rgba(90,55,35,0.10)",
        fontFamily: "'Lora', serif",
        fontStyle: "italic",
        fontSize: 11,
        color: MUTED,
      }}>
        Example 🌿
      </div>

      <DemoBoardHeader />

      {/* Tiles */}
      <div style={{ padding: "12px 10px 0" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            {col1.map((tile) => <DemoTile key={tile.id} tile={tile} />)}
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8, marginTop: 18 }}>
            {col2.map((tile) => <DemoTile key={tile.id} tile={tile} />)}
          </div>
        </div>
      </div>

      {/* Slideshow button */}
      <div style={{ textAlign: "center", padding: "20px 16px 80px" }}>
        <p style={{
          fontFamily: "'Lora', serif",
          fontStyle: "italic",
          fontSize: 11,
          color: MUTED,
          opacity: 0.7,
          marginBottom: 8,
        }}>
          View as a film
        </p>
        <button
          onClick={onSlideshow}
          style={{
            background: "rgba(255,252,248,0.92)",
            border: "1px solid rgba(196,137,106,0.25)",
            borderRadius: 32,
            padding: "9px 22px",
            fontFamily: "'Lora', serif",
            fontSize: 14,
            color: MUTED,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(139,107,94,0.08)",
          }}
        >
          Watch slideshow ▶
        </button>
      </div>

      {/* Floating CTA */}
      <div style={{
        position: "absolute",
        bottom: 20,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 20,
      }}>
        <Link
          href="/opprett"
          style={{
            display: "inline-block",
            background: ACCENT,
            color: "#fff",
            border: "none",
            borderRadius: 50,
            padding: "11px 26px",
            fontFamily: "'Lora', serif",
            fontSize: 14,
            textDecoration: "none",
            boxShadow: "0 4px 16px rgba(196,137,106,0.40)",
            whiteSpace: "nowrap",
          }}
        >
          Create a Careboard 🌿
        </Link>
      </div>
    </div>
  );
}

/* ── DemoBoardHeader ────────────────────────────────────────────── */

function DemoBoardHeader() {
  return (
    <div style={{ position: "relative" }}>
      <div style={{
        width: "100%",
        height: 140,
        background: "#F5EFE6",
        position: "relative",
        overflow: "hidden",
      }}>
        <img
          src={getAssetUrl("images/banner-healing.png")}
          alt=""
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
            pointerEvents: "none",
            userSelect: "none",
          }}
        />
        {/* Avatar circle */}
        <div style={{
          position: "absolute",
          bottom: -52,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          width: 104,
          height: 104,
          borderRadius: "50%",
          border: "4px solid #fff",
          background: "#F5EFE6",
          boxShadow: "0 4px 16px rgba(90,55,35,0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}>
          <img
            src={getAssetUrl("images/wreath.png")}
            alt=""
            aria-hidden="true"
            style={{ width: "80%", height: "80%", objectFit: "contain", opacity: 0.75 }}
          />
        </div>
      </div>
      <div style={{ textAlign: "center", paddingTop: 64, paddingBottom: 12, paddingLeft: 16, paddingRight: 16 }}>
        <p style={{
          fontFamily: "'Playfair Display', serif",
          fontStyle: "italic",
          fontSize: 24,
          color: WARM,
          marginBottom: 6,
        }}>
          Marie
        </p>
        <p style={{
          fontFamily: "'Lora', serif",
          fontStyle: "italic",
          fontSize: 12,
          color: MUTED,
          lineHeight: 1.6,
          maxWidth: 270,
          margin: "0 auto",
        }}>
          Sending you all the love in the world 🌿
        </p>
      </div>
    </div>
  );
}

/* ── DemoTile ───────────────────────────────────────────────────── */

function DemoTile({ tile }: { tile: DemoTileType }) {
  const isPhoto = tile.type === "photo";

  return (
    <div style={{
      background: "#fff",
      borderRadius: 12,
      boxShadow: "0 2px 10px rgba(90,55,35,0.09)",
      transform: `rotate(${tile.rotation}deg)`,
      overflow: "hidden",
      padding: isPhoto ? 0 : "10px 10px 12px",
    }}>
      {isPhoto ? (
        <>
          <div style={{ width: "100%", aspectRatio: "4 / 3", background: "#F5EFE6", overflow: "hidden" }}>
            <img
              src={getAssetUrl(tile.photo!)}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <div style={{ padding: "8px 10px 10px" }}>
            <p style={{
              fontFamily: "'Lora', serif",
              fontWeight: 600,
              fontSize: 10,
              color: ACCENT,
              marginBottom: 4,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}>
              {tile.contributor}
            </p>
            <p style={{
              fontFamily: "'Lora', serif",
              fontStyle: "italic",
              fontSize: 12,
              color: WARM,
              lineHeight: 1.45,
              marginBottom: tile.caption ? 6 : 0,
            }}>
              {tile.message}
            </p>
            {tile.caption && (
              <p style={{
                fontFamily: "'Lora', serif",
                fontStyle: "italic",
                fontSize: 9,
                color: MUTED,
                opacity: 0.7,
                borderTop: "1px solid rgba(196,137,106,0.15)",
                paddingTop: 5,
                lineHeight: 1.4,
              }}>
                {tile.caption}
              </p>
            )}
          </div>
        </>
      ) : (
        <>
          <p style={{
            fontFamily: "'Lora', serif",
            fontWeight: 600,
            fontSize: 10,
            color: ACCENT,
            marginBottom: 6,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}>
            {tile.contributor}
          </p>
          <p style={{
            fontFamily: "'Lora', serif",
            fontStyle: "italic",
            fontSize: 13,
            color: WARM,
            lineHeight: 1.5,
            textAlign: "center",
          }}>
            {tile.message}
          </p>
        </>
      )}
    </div>
  );
}

/* ── DemoSlideshow ──────────────────────────────────────────────── */

function DemoSlideshow({
  tiles,
  index,
  onNext,
  onPrev,
  onClose,
}: {
  tiles: DemoTileType[];
  index: number;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}) {
  const isFinalSlide = index >= tiles.length;
  const tile = isFinalSlide ? null : tiles[index];

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") onNext();
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onNext, onPrev, onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(35,20,10,0.92)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
      onClick={onClose}
    >
      <button
        onClick={onClose}
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          background: "rgba(255,255,255,0.10)",
          border: "none",
          borderRadius: "50%",
          width: 40,
          height: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          color: "#fff",
        }}
      >
        <X size={18} />
      </button>

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          style={{ width: "100%", maxWidth: 460, textAlign: "center" }}
          onClick={(e) => e.stopPropagation()}
        >
          {isFinalSlide ? (
            <div>
              <div style={{
                width: 120,
                height: 120,
                borderRadius: "50%",
                overflow: "hidden",
                margin: "0 auto 28px",
                border: "3px solid rgba(255,255,255,0.25)",
                background: "#F5EFE6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}>
                <Heart size={48} color={ACCENT} strokeWidth={1} />
              </div>
              <p style={{
                fontFamily: "'Playfair Display', serif",
                fontStyle: "italic",
                fontSize: "clamp(22px, 5vw, 34px)",
                color: "#fff",
                lineHeight: 1.3,
              }}>
                All this love, just for Marie. 🌿
              </p>
            </div>
          ) : tile!.type === "photo" ? (
            <div style={{
              background: "#fff",
              borderRadius: 16,
              boxShadow: "0 12px 48px rgba(0,0,0,0.40)",
              overflow: "hidden",
              maxWidth: 340,
              margin: "0 auto",
            }}>
              <div style={{ width: "100%", height: 220, overflow: "hidden", background: "#F5EFE6" }}>
                <img
                  src={getAssetUrl(tile!.photo!)}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
              <div style={{ padding: "14px 16px 16px" }}>
                <p style={{
                  fontFamily: "'Lora', serif",
                  fontWeight: 600,
                  fontSize: 11,
                  color: ACCENT,
                  letterSpacing: "0.10em",
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}>
                  {tile!.contributor}
                </p>
                <p style={{
                  fontFamily: "'Lora', serif",
                  fontStyle: "italic",
                  fontSize: 15,
                  color: WARM,
                  lineHeight: 1.6,
                  marginBottom: tile!.caption ? 8 : 0,
                }}>
                  {tile!.message}
                </p>
                {tile!.caption && (
                  <p style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: 12, color: MUTED }}>
                    {tile!.caption}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div>
              <p style={{
                fontFamily: "'Lora', serif",
                fontStyle: "italic",
                fontSize: 12,
                color: "rgba(255,255,255,0.45)",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginBottom: 28,
              }}>
                {tile!.contributor}
              </p>
              <p style={{
                fontFamily: "'Lora', serif",
                fontStyle: "italic",
                fontSize: "clamp(18px, 3.5vw, 24px)",
                color: "#fff",
                lineHeight: 1.6,
                marginBottom: tile!.caption ? 20 : 0,
              }}>
                {tile!.message}
              </p>
              {tile!.caption && (
                <p style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: 13, color: "rgba(255,255,255,0.45)" }}>
                  {tile!.caption}
                </p>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div
        style={{
          position: "absolute",
          bottom: 32,
          left: 0,
          right: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onPrev}
          disabled={index === 0}
          style={{
            background: "rgba(255,255,255,0.10)",
            border: "none",
            borderRadius: "50%",
            width: 40,
            height: 40,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: index === 0 ? "not-allowed" : "pointer",
            opacity: index === 0 ? 0.3 : 1,
            color: "#fff",
          }}
        >
          <ChevronLeft size={18} />
        </button>

        <div style={{ display: "flex", gap: 6 }}>
          {[...Array(tiles.length + 1)].map((_, i) => (
            <div
              key={i}
              style={{
                width: i === index ? 20 : 6,
                height: 6,
                borderRadius: 3,
                background: i === index ? "#fff" : "rgba(255,255,255,0.30)",
                transition: "all 0.3s ease",
              }}
            />
          ))}
        </div>

        <button
          onClick={onNext}
          disabled={isFinalSlide}
          style={{
            background: "rgba(255,255,255,0.10)",
            border: "none",
            borderRadius: "50%",
            width: 40,
            height: 40,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: isFinalSlide ? "not-allowed" : "pointer",
            opacity: isFinalSlide ? 0.3 : 1,
            color: "#fff",
          }}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </motion.div>
  );
}
