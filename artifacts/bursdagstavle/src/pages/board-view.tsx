import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRoute, Link } from "wouter";
import { useGetTavle, useBursdagstavler, getMineTileIds } from "@/hooks/use-bursdag";
import { useIsMobile } from "@/hooks/use-mobile";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { getAssetUrl } from "@/lib/utils";
import { Illustrasjon } from "@/lib/illustrations";
import { Plus, X, LayoutGrid, Pencil, Trash2, ChevronLeft, ChevronRight, Link2, Settings, ImagePlus, Share2, Copy, MessageCircle } from "lucide-react";
import type { Tile } from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";
import Contribute from "@/pages/contribute";
import { SplashScreen } from "@/components/splash-screen";

const TILE_ROTATIONS = [-1.5, 0.8, -0.5, 1.8, -1.2];

function compressImageFile(file: File, maxDim = 1200, quality = 0.85): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { naturalWidth: w, naturalHeight: h } = img;
      if (w > maxDim || h > maxDim) {
        if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
        else { w = Math.round(w * maxDim / h); h = maxDim; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => {
        resolve(blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file);
      }, "image/jpeg", quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

const BANNER_GRADIENTS: Record<string, string> = {
  navy: "linear-gradient(135deg, #1B2E5E 0%, #2C4A8A 35%, #8BA3C4 65%, #D8CFC0 100%)",
  rose: "linear-gradient(135deg, #C84040 0%, #D47060 35%, #E8A898 65%, #F8E0D8 100%)",
  sky: "linear-gradient(135deg, #3A8AC0 0%, #6AAED8 35%, #A8D4F0 65%, #DCF0FF 100%)",
};

const BANNER_IMAGE_THEMES = new Set(["healing", "strength", "comfort"]);

function getBannerImageUrl(theme: string): string {
  const base = import.meta.env.BASE_URL;
  return `${base}images/banner-${theme}.png`;
}

function getThemeColors(theme: string): { accent: string; secondary: string; pillBg: string } {
  switch (theme) {
    case "healing":  return { accent: "#C8A850", secondary: "#A08830", pillBg: "rgba(200,168,80,0.10)"  };
    case "strength": return { accent: "#5E876A", secondary: "#7A9E84", pillBg: "rgba(94,135,106,0.10)"  };
    case "comfort":  return { accent: "#4A6A9E", secondary: "#6A82A8", pillBg: "rgba(74,106,158,0.10)"  };
    case "navy":     return { accent: "#4A6A9E", secondary: "#6A82A8", pillBg: "rgba(74,106,158,0.10)"  };
    case "rose":     return { accent: "#C84040", secondary: "#A85050", pillBg: "rgba(200,64,64,0.10)"   };
    case "sky":      return { accent: "#3A8AC0", secondary: "#5A96BA", pillBg: "rgba(58,138,192,0.10)"  };
    default:         return { accent: "#C4896A", secondary: "#9A7060", pillBg: "rgba(196,137,106,0.10)" };
  }
}

function getBannerStyle(board: any): React.CSSProperties {
  const theme = board.banner_theme ?? "navy";
  if (theme === "custom" && board.banner_custom_url) {
    return {
      backgroundImage: `url(${board.banner_custom_url})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  if (BANNER_IMAGE_THEMES.has(theme)) {
    return {
      backgroundImage: `url(${getBannerImageUrl(theme)})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  const gradient = BANNER_GRADIENTS[theme] ?? BANNER_GRADIENTS["navy"];
  return { background: gradient };
}

/* ─── Banner edit modal ─────────────────────────────────────────── */

type BannerTheme = "healing" | "strength" | "comfort" | "custom";

const BANNER_OPTIONS: { theme: BannerTheme; label: string }[] = [
  { theme: "healing",  label: "Healing"  },
  { theme: "strength", label: "Strength" },
  { theme: "comfort",  label: "Comfort"  },
  { theme: "custom",   label: "Custom"   },
];

const TEAL = "#6B8E8A";

function getModalPreviewStyle(
  theme: BannerTheme,
  customPreview?: string | null,
): React.CSSProperties {
  if (theme === "custom") {
    if (customPreview) return { backgroundImage: `url(${customPreview})`, backgroundSize: "cover", backgroundPosition: "center" };
    return { background: "#F5F8F5" };
  }
  if (BANNER_IMAGE_THEMES.has(theme)) {
    return { backgroundImage: `url(${getBannerImageUrl(theme)})`, backgroundSize: "cover", backgroundPosition: "center" };
  }
  return { background: BANNER_GRADIENTS[theme] ?? BANNER_GRADIENTS["navy"] };
}

function BannerEditModal({ board, slug, onClose }: { board: any; slug: string; onClose: () => void }) {
  const isMobile = useIsMobile();
  const { updateBanner, uploadPhoto } = useBursdagstavler();
  const savedTheme = (board.banner_theme ?? "healing") as BannerTheme;
  const [selectedTheme, setSelectedTheme] = useState<BannerTheme>(savedTheme);
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [customPreview, setCustomPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const customFileRef = useRef<HTMLInputElement>(null);

  const handleCustomFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 10 * 1024 * 1024) return;
    setCustomFile(file);
    setCustomPreview(URL.createObjectURL(file));
    setSelectedTheme("custom");
    e.target.value = "";
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let customUrl: string | null | undefined = undefined;
      if (selectedTheme === "custom" && customFile) {
        customUrl = await uploadPhoto(customFile);
      } else if (selectedTheme !== "custom") {
        customUrl = null;
      }
      await updateBanner.mutateAsync({ slug, banner_theme: selectedTheme, banner_custom_url: customUrl });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const content = (
    <div>
      <h2
        style={{
          fontFamily: "'Cormorant Garamond', 'Playfair Display', serif",
          fontStyle: "italic",
          fontSize: "22px",
          color: "#5A3723",
          marginBottom: "20px",
          textAlign: "center",
        }}
      >
        Change {board.pasientNavn}'s background
      </h2>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        {BANNER_OPTIONS.map(opt => {
          const isActive = selectedTheme === opt.theme;
          const baseStyle = opt.theme !== "custom"
            ? getModalPreviewStyle(opt.theme)
            : customPreview
            ? { backgroundImage: `url(${customPreview})`, backgroundSize: "cover", backgroundPosition: "center" }
            : { background: "#F5F8F5" };
          const cardStyle: React.CSSProperties = {
            height: "80px",
            borderRadius: "12px",
            cursor: "pointer",
            border: isActive
              ? `2px solid ${TEAL}`
              : opt.theme === "custom" && !customPreview
              ? "2px dashed #8FAF8A"
              : "2px solid transparent",
            boxShadow: isActive
              ? "0 4px 16px rgba(107,142,138,0.25)"
              : "0 2px 8px rgba(90,55,35,0.10)",
            position: "relative",
            overflow: "hidden",
            ...baseStyle,
          };
          return (
            <div key={opt.theme}>
              <div
                style={cardStyle}
                onClick={() => {
                  if (opt.theme === "custom") {
                    customFileRef.current?.click();
                  } else {
                    setSelectedTheme(opt.theme);
                  }
                }}
              >
                {opt.theme === "custom" && !customPreview && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px",
                    }}
                  >
                    <ImagePlus style={{ width: "18px", height: "18px", color: "#8FAF8A" }} />
                    <span style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "11px", color: "#8B7B70" }}>
                      Upload your own
                    </span>
                  </div>
                )}
              </div>
              <p
                style={{
                  fontFamily: "'Lora', serif",
                  fontSize: "11px",
                  color: "#5A3723",
                  textAlign: "center",
                  marginTop: "4px",
                }}
              >
                {opt.label}
              </p>
            </div>
          );
        })}
      </div>
      <input
        type="file"
        ref={customFileRef}
        onChange={handleCustomFile}
        accept="image/jpeg,image/png,image/webp"
        style={{ display: "none" }}
      />
      <button
        onClick={handleSave}
        disabled={isSaving}
        style={{
          width: "100%",
          padding: "12px",
          background: TEAL,
          color: "#fff",
          border: "none",
          borderRadius: "10px",
          fontFamily: "'Lora', serif",
          fontSize: "15px",
          cursor: isSaving ? "not-allowed" : "pointer",
          opacity: isSaving ? 0.7 : 1,
          marginBottom: "12px",
        }}
      >
        {isSaving ? "Saving…" : "Save background"}
      </button>
      <div style={{ textAlign: "center" }}>
        <button
          onClick={onClose}
          style={{
            fontFamily: "'Lora', serif",
            fontStyle: "italic",
            fontSize: "13px",
            color: "#8B7B70",
            background: "none",
            border: "none",
            cursor: "pointer",
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 100 }}>
      <div
        onClick={onClose}
        style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)" }}
      />
      {isMobile ? (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 30, stiffness: 300 }}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            background: "#FFFCF8",
            borderRadius: "20px 20px 0 0",
            padding: "28px 20px 40px",
          }}
        >
          {content}
        </motion.div>
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            style={{
              position: "relative",
              background: "#FFFCF8",
              borderRadius: "20px",
              padding: "36px",
              width: "min(460px, 90vw)",
            }}
          >
            {content}
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default function BoardView() {
  const [, params] = useRoute("/tavle/:slug");
  const slug = params?.slug;
  const isMobile = useIsMobile();
  const { data: board, isLoading, isError, error } = useGetTavle(slug || "", {
    query: { enabled: !!slug, refetchInterval: 10000, queryKey: getGetTavleQueryKey(slug || "") }
  });
  const [mode, setMode] = useState<"scroll" | "slideshow">("scroll");
  const [mineTileIds, setMineTileIds] = useState<string[]>([]);
  const [editingTile, setEditingTile] = useState<Tile | null>(null);
  const [showBidra, setShowBidra] = useState(false);
  const [expandIndex, setExpandIndex] = useState<number | null>(null);
  const savedScrollY = useRef(0);
  const [numCols, setNumCols] = useState(() => window.innerWidth >= 1024 ? 3 : 2);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    setMineTileIds(getMineTileIds());
  }, []);

  useEffect(() => {
    if (slug) {
      setIsOrganizer(localStorage.getItem(`careboard_organizer_${slug}`) === "true");
    }
  }, [slug]);

  useEffect(() => {
    const handler = () => setNumCols(window.innerWidth >= 1024 ? 3 : 2);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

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
          <p className="text-lg font-display text-foreground mb-2">Something went wrong</p>
          <p className="text-muted-foreground font-sans text-sm">Please try again later.</p>
        </div>
      </div>
    );
  }

  if (isLoading || !board) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background relative">
        {slug && !splashDone && (
          <SplashScreen slug={slug} boardLoaded={false} onDismiss={() => setSplashDone(true)} />
        )}

        <div className="w-12 h-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </div>
    );
  }

  const hasTiles = board.tiles && board.tiles.length > 0;
  const imageTiles: Tile[] = (board.tiles || []).filter((t: Tile) => !!t.bildeUrl);

  const handleEditClose = () => {
    setEditingTile(null);
    setMineTileIds(getMineTileIds());
  };

  const handleExpandClose = () => {
    setExpandIndex(null);
    requestAnimationFrame(() => window.scrollTo(0, savedScrollY.current));
  };

  const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}tavle/${slug}`;

  const handleCopyBoardLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 3000);
  };

  const handleWhatsApp = () => {
    const text = `I created a Careboard for ${board?.pasientNavn ?? "someone special"} who is going through something difficult right now. Add your love — a message, a prayer, a photo from a time you shared together. It takes two minutes and no account is needed. They will open it when they are ready: ${shareUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-background relative selection:bg-primary/20">
      {/* Splash screen — first-time visit only, organizers skip automatically */}
      {slug && !splashDone && (
        <SplashScreen
          slug={slug}
          boardLoaded={true}
          onDismiss={() => setSplashDone(true)}
          name={board.pasientNavn}
          introFotoUrl={board.introFotoUrl ?? null}
        />
      )}
      {/* Ceiling decoration — fixed at top, only visible in scroll mode */}
      {mode === "scroll" && (
        <img
          src="/images/pynten.png"
          alt=""
          style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "auto", opacity: 0.12, zIndex: 0, pointerEvents: "none" }}
        />
      )}
      <AnimatePresence mode="wait">
        {mode === "scroll" ? (
          <motion.div key="scroll" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="pb-32 min-h-screen">
            <BoardHeader board={board} isOrganizer={isOrganizer} onEditBanner={() => setShowBannerModal(true)} />
            <div className="max-w-6xl mx-auto px-3 sm:px-8 mt-6">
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
                  <div className="flex sm:hidden justify-center mb-5 -mt-4">
                    <button
                      onClick={() => setMode("slideshow")}
                      className="flex items-center gap-2 text-[#8B6B5E]/60 hover:text-[#8B6B5E]/90 transition-colors"
                      style={{
                        fontFamily: "'Lora', serif",
                        fontStyle: "normal",
                        fontSize: "16px",
                        background: "rgba(255,252,248,0.92)",
                        borderRadius: "32px",
                        padding: "8px 20px",
                        boxShadow: "0 2px 8px rgba(139,107,94,0.09)",
                      }}
                    >
                      <span style={{ fontSize: "17px", lineHeight: 1 }}>▶</span>
                      Se som slideshow
                    </button>
                  </div>
                  <div className="masonry-grid">
                    {Array.from({ length: numCols }, (_, c) => (
                      <div key={c} className="masonry-col">
                        {board.tiles
                          .map((tile, i) => ({ tile, i }))
                          .filter((_, j) => j % numCols === c)
                          .map(({ tile, i }) => (
                            <motion.div key={tile.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: i * 0.08, ease: "easeOut" }} className="masonry-item" style={{ '--tile-rotate': `${TILE_ROTATIONS[i % 5]}deg` } as React.CSSProperties}>
                              <TileComponent
                                tile={tile}
                                isOwn={mineTileIds.includes(tile.id)}
                                onEdit={() => setEditingTile(tile)}
                                onExpand={tile.bildeUrl ? () => {
                                  savedScrollY.current = window.scrollY;
                                  setExpandIndex(imageTiles.findIndex(t => t.id === tile.id));
                                } : undefined}
                              />
                            </motion.div>
                          ))
                        }
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState name={board.pasientNavn} />
              )}
            </div>
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2">
              <div className="flex items-center gap-2 flex-nowrap">
                {isOrganizer && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full px-4 shadow-warm-lg h-10 bg-white/90 border-warm-gold/30 whitespace-nowrap text-xs sm:text-sm sm:px-5 sm:h-11"
                    onClick={() => setShowShareSheet(true)}
                  >
                    <Share2 className="w-3.5 h-3.5 mr-1.5 sm:w-4 sm:h-4 sm:mr-2" /> Share board
                  </Button>
                )}
                <Button size="sm" className="rounded-full px-4 shadow-warm-lg h-10 whitespace-nowrap text-xs sm:text-sm sm:px-6 sm:h-11" onClick={() => setShowBidra(true)}>
                  <Plus className="w-3.5 h-3.5 mr-1.5 sm:w-4 sm:h-4 sm:mr-2" /> Send love
                </Button>
              </div>
              <Link
                href={`/manage/${slug}`}
                className="flex items-center gap-1 hover:opacity-80 transition-opacity"
                style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "12px", color: "#8B7B70" }}
              >
                <Settings className="w-3 h-3" />
                Manage board
              </Link>
            </div>

            {/* Share sheet overlay — organizer only */}
            <AnimatePresence>
              {showShareSheet && (
                <motion.div
                  key="share-sheet-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[60] flex items-end justify-center"
                  style={{ background: "rgba(30,20,10,0.35)", backdropFilter: "blur(2px)" }}
                  onClick={() => setShowShareSheet(false)}
                >
                  <motion.div
                    key="share-sheet"
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: "100%", opacity: 0 }}
                    transition={{ type: "spring", damping: 28, stiffness: 320 }}
                    className="w-full max-w-md rounded-t-3xl p-6 space-y-4 shadow-xl"
                    style={{ background: "#FDFAF5" }}
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="w-10 h-1 rounded-full bg-warm-gold/30 mx-auto mb-2" />
                    <p style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", fontSize: "20px", color: "#5A3723", textAlign: "center", marginBottom: "4px" }}>
                      Invite loved ones
                    </p>
                    <p style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "13px", color: "#8B7B70", textAlign: "center", marginBottom: "8px" }}>
                      The more people who show up — the more {board.pasientNavn} will feel it.
                    </p>
                    <Button
                      onClick={handleCopyBoardLink}
                      size="lg"
                      className="w-full justify-start gap-3"
                      style={{ background: "#6B8E8A", borderColor: "#6B8E8A" }}
                    >
                      <Copy className="w-5 h-5 opacity-80" />
                      {copiedShare ? "Link copied. Now share it. 🌿" : "Copy link"}
                    </Button>
                    <Button
                      onClick={handleWhatsApp}
                      variant="secondary"
                      size="lg"
                      className="w-full justify-start gap-3 text-[#075E54] hover:text-[#075E54] hover:bg-[#25D366]/10 border-transparent"
                    >
                      <MessageCircle className="w-5 h-5 text-[#25D366]" />
                      Share on WhatsApp
                    </Button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : isMobile ? (
          <MobileSlideshowMode key="slideshow-mobile" board={board} onClose={() => setMode("scroll")} />
        ) : (
          <DesktopSlideshowMode key="slideshow-desktop" board={board} onClose={() => setMode("scroll")} />
        )}
      </AnimatePresence>

      {/* Inline edit panel */}
      <AnimatePresence>
        {editingTile && (
          <EditTilePanel
            tile={editingTile}
            slug={slug!}
            onClose={handleEditClose}
          />
        )}
      </AnimatePresence>

      {/* Image expand overlay */}
      <AnimatePresence>
        {expandIndex !== null && (
          <ImageExpandView
            tiles={imageTiles}
            startIndex={expandIndex}
            onClose={handleExpandClose}
          />
        )}
      </AnimatePresence>

      {/* Contribute overlay */}
      <AnimatePresence>
        {showBidra && (
          <motion.div
            key="bidra-overlay"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="fixed inset-0 z-[60] bg-background overflow-y-auto"
          >
            <Contribute inlineSlug={slug!} onClose={() => setShowBidra(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Banner edit modal */}
      <AnimatePresence>
        {showBannerModal && (
          <BannerEditModal
            key="banner-modal"
            board={board}
            slug={slug!}
            onClose={() => setShowBannerModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Edit Tile Panel ──────────────────────────────────────────── */

function EditTilePanel({ tile, slug, onClose }: { tile: Tile; slug: string; onClose: () => void }) {
  const { updateTile, deleteTile, uploadPhoto } = useBursdagstavler();
  const [name, setName] = useState(tile.bidragsyterNavn || "");
  const [message, setMessage] = useState(tile.melding || "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(tile.bildeUrl || null);
  const [imageClearedUrl, setImageClearedUrl] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadError, setUploadError] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, []);

  useEffect(() => { autoResize(); }, [message, autoResize]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const raw = e.target.files[0];
      e.target.value = "";
      const file = await compressImageFile(raw);
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setImageClearedUrl(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setIsSaving(true);
    setUploadError(false);
    try {
      let bildeUrl: string | null | undefined = undefined;
      if (imageFile) {
        bildeUrl = await uploadPhoto(imageFile);
        if (!bildeUrl) {
          setUploadError(true);
          setIsSaving(false);
          return;
        }
      } else if (imageClearedUrl) {
        bildeUrl = null;
      }
      await updateTile.mutateAsync({
        slug,
        tileId: tile.id,
        data: {
          bidragsyterNavn: name,
          melding: message || null,
          ...(bildeUrl !== undefined ? { bildeUrl } : {}),
        },
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteTile.mutateAsync({ slug, tileId: tile.id });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center"
      style={{ background: "rgba(60,40,25,0.45)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="relative bg-[#FAF8F5] w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
        style={{ maxHeight: "92dvh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-[#EDE5DC]">
          <span style={{ fontFamily: "'Playfair Display', serif", fontStyle: "italic", fontSize: "22px", color: "#5A3723" }}>
            Edit message
          </span>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-[#EDE5DC] transition-colors"
          >
            <X className="w-4 h-4 text-[#8B6B5E]" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-sans font-medium text-foreground/70">Ditt navn</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#D4A5A0]/40 bg-white px-3 py-2.5 text-sm font-sans focus:outline-none focus:border-[#D4A5A0] transition-colors"
              placeholder="skriv navnet ditt her"
            />
          </div>

          {/* Image area */}
          <div className="space-y-1.5">
            <label className="text-sm font-sans font-medium text-foreground/70">Photo (optional)</label>
            <div
              className="relative overflow-hidden rounded-xl border border-[#D4A5A0]/30 bg-[#F5EDE4] cursor-pointer"
              style={{ aspectRatio: "16/7" }}
              onClick={() => fileInputRef.current?.click()}
            >
              {imagePreview && !imageClearedUrl ? (
                <div className="absolute inset-0 group">
                  <img src={imagePreview} alt="Bilde" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "13px", color: "white" }}>Change photo</span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setImagePreview(null);
                      setImageFile(null);
                      setImageClearedUrl(true);
                    }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center shadow"
                    aria-label="Remove photo"
                  >
                    <X className="w-3.5 h-3.5 text-[#C8A09A]" />
                  </button>
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                  <span style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "13px", color: "#8B6B5E", opacity: 0.7 }}>
                    Click to upload a photo
                  </span>
                </div>
              )}
            </div>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
          </div>

          {/* Message */}
          <div className="space-y-1.5">
            <label className="text-sm font-sans font-medium text-foreground/70">Message</label>
            <div
              className="relative rounded-xl border border-[#D4A5A0]/40 bg-white overflow-hidden"
              style={{ minHeight: "120px" }}
              onClick={() => textareaRef.current?.focus()}
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute left-3 right-3 pointer-events-none"
                  style={{
                    top: `${44 + i * 34}px`,
                    height: "1px",
                    background: "linear-gradient(to right, transparent, rgba(212,165,160,0.45) 15%, rgba(212,165,160,0.55) 50%, rgba(212,165,160,0.45) 85%, transparent)",
                  }}
                />
              ))}
              <textarea
                ref={textareaRef}
                value={message}
                onChange={(e) => { setMessage(e.target.value); autoResize(); }}
                style={{
                  display: "block",
                  width: "100%",
                  minHeight: "120px",
                  fontFamily: "'Caveat', cursive",
                  fontSize: "18px",
                  color: "#3D3530",
                  backgroundColor: "transparent",
                  border: "none",
                  outline: "none",
                  resize: "none",
                  lineHeight: "34px",
                  paddingTop: "14px",
                  paddingLeft: "12px",
                  paddingRight: "12px",
                  paddingBottom: "12px",
                  overflowY: "hidden",
                }}
                placeholder="Leave a message..."
              />
            </div>
          </div>

          {/* Actions */}
          {uploadError && (
            <p className="text-sm text-center" style={{ color: "#B04040", fontFamily: "'Lora', serif", fontStyle: "italic" }}>
              Photo upload failed. Please try a smaller image.
            </p>
          )}
          <div className="flex gap-3 pt-1">
            <Button
              onClick={handleSave}
              disabled={!name.trim() || isSaving}
              className="flex-1 h-11"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="h-11"
              disabled={isSaving}
            >
              Cancel
            </Button>
          </div>

          {/* Delete section */}
          <div className="pt-2 border-t border-[#EDE5DC]">
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-2 text-sm font-sans text-red-400 hover:text-red-500 transition-colors"
                style={{ fontFamily: "'Lora', serif", fontStyle: "italic" }}
              >
                <Trash2 className="w-4 h-4" />
                Delete message
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-sans text-foreground/70">Are you sure? This cannot be undone.</p>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={handleDelete}
                    disabled={isDeleting}
                    size="sm"
                    className="h-9 border-red-300 text-red-600 hover:bg-red-50"
                  >
                    {isDeleting ? "Deleting..." : "Yes, delete"}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setShowDeleteConfirm(false)}
                    size="sm"
                    className="h-9"
                    disabled={isDeleting}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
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

function BoardHeader({ board, isOrganizer, onEditBanner }: { board: any; isOrganizer: boolean; onEditBanner: () => void }) {
  const age = board.alder ?? null;
  const nameLabel = age !== null ? `${board.pasientNavn} ${age} år` : board.pasientNavn;
  const { accent, secondary, pillBg } = getThemeColors(board.banner_theme ?? "navy");
  const profileRef = useRef<HTMLDivElement>(null);
  const [profileSize, setProfileSize] = useState(140);
  useEffect(() => {
    if (profileRef.current) setProfileSize(profileRef.current.offsetWidth);
  }, []);

  return (
    <div className="relative">
      {/* Coloured banner */}
      <div
        className="w-full h-[200px] sm:h-[240px] relative"
        style={{ ...getBannerStyle(board), overflow: "visible" }}
      >
        {/* Organiser pencil button */}
        {isOrganizer && (
          <button
            onClick={onEditBanner}
            aria-label="Edit banner"
            style={{
              position: "absolute",
              bottom: "12px",
              right: "12px",
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: "rgba(255, 252, 248, 0.80)",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(90, 55, 35, 0.22)",
              zIndex: 10,
            }}
          >
            <Pencil style={{ width: "15px", height: "15px", color: "#5A3723" }} />
          </button>
        )}
        {/* Profile photo circle */}
        <div
          className="absolute -bottom-[70px] sm:-bottom-[90px]"
          style={{ left: "50%", transform: "translateX(-50%)", zIndex: 10 }}
        >
          <div
            ref={profileRef}
            className="relative w-[140px] h-[140px] sm:w-[180px] sm:h-[180px] rounded-full border-4 border-white overflow-hidden bg-card"
            style={{
              boxShadow: "0 8px 32px rgba(90,55,35,0.18), 0 2px 8px rgba(90,55,35,0.10)",
            }}
          >
            {board.bildeUrl ? (
              board.bildejustering ? (
                <img
                  src={board.bildeUrl}
                  alt={board.pasientNavn}
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: `translate(calc(-50% + ${board.bildejustering.x * profileSize}px), calc(-50% + ${board.bildejustering.y * profileSize}px)) scale(${board.bildejustering.scale})`,
                    transformOrigin: "center center",
                    minWidth: "100%",
                    minHeight: "100%",
                    objectFit: "contain",
                  }}
                />
              ) : (
                <img src={board.bildeUrl} alt={board.pasientNavn} className="w-full h-full object-cover" />
              )
            ) : (
              <img src={getAssetUrl("images/wreath.png")} alt="Wreath" className="w-full h-full object-cover opacity-80 p-2" />
            )}
          </div>
        </div>
      </div>

      {/* Content below banner – padding accommodates the profile photo overlap */}
      <div className="text-center pt-[78px] sm:pt-[98px] px-4 pb-8">
        {/* Name badge — pill with theme-tinted background */}
        <div
          style={{
            background: pillBg,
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
              color: accent,
              whiteSpace: "nowrap",
            }}
          >
            {nameLabel}
          </span>
        </div>

        {board.åpningslinje && (
          <p className="font-sans italic text-base max-w-lg mx-auto leading-relaxed mt-4" style={{ color: secondary }}>
            "{board.åpningslinje}"
          </p>
        )}
      </div>
    </div>
  );
}

function EmptyState({ name }: { name: string }) {
  return (
    <div className="text-center py-16 bg-card rounded-3xl border border-white border-dashed shadow-warm-sm">
      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-6 opacity-50">
        <LayoutGrid className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-2xl font-display mb-2">The board is brand new.</h3>
      <p className="text-muted-foreground">Be the first to add your love. 🌿</p>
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

function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      title="Edit your message"
      style={{
        position: "absolute",
        top: "6px",
        right: "6px",
        width: "26px",
        height: "26px",
        borderRadius: "50%",
        background: "rgba(255,255,255,0.88)",
        border: "1px solid rgba(212,165,160,0.4)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        zIndex: 10,
        boxShadow: "0 1px 4px rgba(90,55,35,0.12)",
        padding: 0,
      }}
      aria-label="Edit message"
    >
      <Pencil style={{ width: "11px", height: "11px", color: "#C4896A" }} />
    </button>
  );
}

function TextTileComponent({ tile, isOwn, onEdit }: { tile: Tile; isOwn?: boolean; onEdit?: () => void }) {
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
    <div style={{ position: "relative", width: "100%", transform: `rotate(${rotation}deg)`, padding: "12px 8px 8px 8px", textAlign: "center" }}>
      {isOwn && onEdit && <EditButton onClick={onEdit} />}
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

function TileComponent({ tile, isOwn, onEdit, onExpand }: { tile: Tile; isOwn?: boolean; onEdit?: () => void; onExpand?: () => void }) {
  const [hovered, setHovered] = useState(false);
  if (!tile.bildeUrl) {
    return <TextTileComponent tile={tile} isOwn={isOwn} onEdit={onEdit} />;
  }
  return (
    <div
      onClick={onExpand}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        background: "white",
        padding: "10px 10px 52px 10px",
        borderRadius: "2px",
        transform: "rotate(var(--tile-rotate, 0deg))",
        boxShadow: hovered
          ? "4px 8px 26px rgba(90,55,35,0.22), 0 3px 8px rgba(90,55,35,0.1)"
          : "3px 6px 18px rgba(90,55,35,0.14), 0 2px 5px rgba(90,55,35,0.07)",
        cursor: onExpand ? "pointer" : "default",
        transition: "box-shadow 0.2s ease",
      }}
    >
      {isOwn && onEdit && <EditButton onClick={onEdit} />}
      <div className="w-full overflow-hidden" style={{ aspectRatio: "1 / 1", background: "#F5EDE4" }}>
        <img
          src={tile.bildeUrl}
          alt="Minne"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: hovered ? "scale(1.02)" : "scale(1)",
            transition: "transform 0.25s ease",
          }}
        />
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

/* ─── Image Expand View ────────────────────────────────────────── */

function ImageExpandView({ tiles, startIndex, onClose }: { tiles: Tile[]; startIndex: number; onClose: () => void }) {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const isMobile = useIsMobile();
  const touchStartX = useRef<number | null>(null);
  const tileRotation = TILE_ROTATIONS[currentIndex % TILE_ROTATIONS.length];
  const currentTile = tiles[currentIndex];

  const goNext = useCallback(() => setCurrentIndex(i => Math.min(i + 1, tiles.length - 1)), [tiles.length]);
  const goPrev = useCallback(() => setCurrentIndex(i => Math.max(i - 1, 0)), []);

  const handleTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      if (dx < -40) goNext();
      else if (dx > 40) goPrev();
    }
    touchStartX.current = null;
  };

  if (!currentTile) return null;

  return (
    <motion.div
      key="image-expand"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[70] bg-background flex items-center justify-center overflow-hidden select-none"
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Close */}
      <button
        onClick={e => { e.stopPropagation(); onClose(); }}
        className="absolute top-5 right-5 z-50 w-9 h-9 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-sm shadow-sm"
      >
        <X className="w-4 h-4 text-foreground/70" />
      </button>

      {/* Tile */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentTile.id}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          onClick={e => e.stopPropagation()}
          className="flex items-center justify-center w-full px-16"
        >
          <div style={{ maxWidth: isMobile ? "280px" : "360px", width: "100%", "--tile-rotate": `${tileRotation}deg` } as React.CSSProperties}>
            <TileComponent tile={currentTile} />
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Arrow buttons — desktop only */}
      {!isMobile && tiles.length > 1 && (
        <>
          <button
            onClick={e => { e.stopPropagation(); goPrev(); }}
            disabled={currentIndex === 0}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-sm shadow-sm disabled:opacity-20 hover:bg-white transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-foreground/70" />
          </button>
          <button
            onClick={e => { e.stopPropagation(); goNext(); }}
            disabled={currentIndex === tiles.length - 1}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-sm shadow-sm disabled:opacity-20 hover:bg-white transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-foreground/70" />
          </button>
        </>
      )}

      {/* Progress dots */}
      {tiles.length > 1 && (
        <div className="absolute bottom-10 flex gap-2 items-center">
          {tiles.map((_, i) => (
            <button
              key={i}
              onClick={e => { e.stopPropagation(); setCurrentIndex(i); }}
              style={{
                width: i === currentIndex ? 10 : 7,
                height: i === currentIndex ? 10 : 7,
                borderRadius: "50%",
                background: i === currentIndex ? "#D4A5A0" : "#C4A882",
                opacity: i === currentIndex ? 1 : 0.4,
                transition: "all 0.3s ease",
              }}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}

/* ─── Mobile Slideshow ─────────────────────────────────────────── */

function MobileSlideshowMode({ board, onClose }: { board: any; onClose: () => void }) {
  const tiles: Tile[] = board.tiles || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const touchStartX = useRef<number | null>(null);
  const isOutro = currentIndex >= tiles.length;
  const currentTile = !isOutro ? tiles[currentIndex] : null;
  const tileRotation = TILE_ROTATIONS[currentIndex % TILE_ROTATIONS.length];
  const themeColors = getThemeColors(board.banner_theme ?? "navy");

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
            <h2 className="text-4xl font-display italic leading-tight" style={{ color: themeColors.accent }}>
              {board.pasientNavn}. <br />Gratulerer med dagen. <br />
              <span className="not-italic mt-4 block text-3xl" style={{ color: themeColors.secondary }}>Denne er til deg.</span>
            </h2>
            <div className="mt-10 flex flex-col items-center gap-2">
              <Button onClick={onClose} size="lg" variant="outline" className="rounded-full bg-transparent">Lukk slideshow</Button>
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-2 px-5 py-2 rounded-full text-sm font-sans transition-colors"
                style={{ color: "#7A9B7E" }}
              >
                <Link2 className="w-4 h-4" />
                {copied ? "Lenke kopiert ✓" : "Del bursdagstavlen"}
              </button>
            </div>
          </motion.div>
        ) : currentTile ? (
          <motion.div key={currentTile.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.4, ease: "easeInOut" }}
            className="flex items-center justify-center px-8 w-full"
          >
            <div style={{ maxWidth: "280px", width: "100%", "--tile-rotate": `${tileRotation}deg` } as React.CSSProperties}>
              <TileComponent tile={currentTile} />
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
  const [copied, setCopied] = useState(false);
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const totalSlides = tiles.length + 1;
  const themeColors = getThemeColors(board.banner_theme ?? "navy");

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
            <h2 className="text-5xl sm:text-7xl font-display italic leading-tight" style={{ color: themeColors.accent }}>
              {board.pasientNavn}. <br />Gratulerer med dagen. <br />
              <span className="not-italic mt-6 block text-4xl sm:text-6xl" style={{ color: themeColors.secondary }}>Denne er til deg.</span>
            </h2>
            <div className="mt-16 flex flex-col items-center gap-2">
              <Button onClick={onClose} size="lg" variant="outline" className="rounded-full bg-transparent">Lukk slideshow</Button>
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-2 px-5 py-2 rounded-full text-sm font-sans transition-colors"
                style={{ color: "#7A9B7E" }}
              >
                <Link2 className="w-4 h-4" />
                {copied ? "Lenke kopiert ✓" : "Del bursdagstavlen"}
              </button>
            </div>
          </motion.div>
        ) : currentTile ? (
          <motion.div key={currentTile.id} initial={{ opacity: 0, filter: "blur(10px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(10px)", position: "absolute" }} transition={{ duration: 1.2, ease: "easeInOut" }}
            className="flex items-center justify-center px-8 w-full"
          >
            <div style={{ maxWidth: "380px", width: "100%" }}>
              <TileComponent tile={currentTile} />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
