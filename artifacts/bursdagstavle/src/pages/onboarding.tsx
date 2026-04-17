import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/page-wrapper";
import { useBursdagstavler } from "@/hooks/use-bursdag";
import { getAssetUrl } from "@/lib/utils";
import { ChevronLeft, Camera, ImagePlus } from "lucide-react";
import { CircularImageEditor } from "@/components/circular-image-editor";

type BannerTheme = "healing" | "strength" | "comfort" | "custom";

const BASE = import.meta.env.BASE_URL;

const BANNER_THEMES: Record<string, { label: string; backgroundImage: string }> = {
  healing:  { label: "Healing",  backgroundImage: `url(${BASE}images/banner-healing.png)`  },
  strength: { label: "Strength", backgroundImage: `url(${BASE}images/banner-strength.png)` },
  comfort:  { label: "Comfort",  backgroundImage: `url(${BASE}images/banner-comfort.png)`  },
};

const PRESET_ORDER: BannerTheme[] = ["healing", "strength", "comfort"];

const TOTAL_STEPS = 3;

const heading = { fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", fontStyle: "italic" };
const lora = { fontFamily: "'Lora', serif" };
const loraDempt = { fontFamily: "'Lora', serif", fontStyle: "italic", color: "#8B7B70" };
const tealbtn = { background: "#6B8E8A", borderColor: "#6B8E8A", borderRadius: "9999px" };

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const { createBoard, uploadPhoto } = useBursdagstavler();

  const [name, setName] = useState("");
  const [openingLine, setOpeningLine] = useState("");
  const [showHint, setShowHint] = useState(false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [adjustingSrc, setAdjustingSrc] = useState<string | null>(null);
  const [adjustingFile, setAdjustingFile] = useState<File | null>(null);

  const [bannerTheme, setBannerTheme] = useState<BannerTheme>("healing");
  const [bannerCustomFile, setBannerCustomFile] = useState<File | null>(null);
  const [bannerCustomPreview, setBannerCustomPreview] = useState<string | null>(null);
  const [bannerFading, setBannerFading] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerFileInputRef = useRef<HTMLInputElement>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (step === 1) {
      hintTimer.current = setTimeout(() => setShowHint(true), 3000);
    }
    return () => { if (hintTimer.current) clearTimeout(hintTimer.current); };
  }, [step]);

  const handleNext = () => { if (step < TOTAL_STEPS) setStep(s => s + 1); };
  const handleBack = () => { if (step > 1) setStep(s => s - 1); };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAdjustingSrc(URL.createObjectURL(file));
      setAdjustingFile(file);
      e.target.value = "";
    }
  };

  const handleBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) return;
      setBannerCustomFile(file);
      setBannerCustomPreview(URL.createObjectURL(file));
      setBannerTheme("custom");
      e.target.value = "";
    }
  };

  const handleEditorConfirm = (blob: Blob) => {
    const file = new File([blob], "photo.jpg", { type: "image/jpeg" });
    setImageFile(file);
    setImagePreview(URL.createObjectURL(blob));
    setAdjustingSrc(null);
    setAdjustingFile(null);
  };

  const handleEditorCancel = () => {
    setAdjustingSrc(null);
    setAdjustingFile(null);
  };

  const handleBannerThemeChange = (theme: BannerTheme) => {
    setBannerFading(true);
    setTimeout(() => {
      setBannerTheme(theme);
      setBannerFading(false);
    }, 150);
  };

  const handleSubmit = async (themeOverride?: BannerTheme) => {
    const effectiveTheme = themeOverride ?? bannerTheme;
    setIsSubmitting(true);
    try {
      let bildeUrl: string | null = null;
      if (imageFile) bildeUrl = await uploadPhoto(imageFile);

      let bannerCustomUrl: string | null = null;
      if (effectiveTheme === "custom" && bannerCustomFile) {
        bannerCustomUrl = await uploadPhoto(bannerCustomFile);
      }

      const res = await createBoard.mutateAsync({
        data: {
          pasientNavn: name,
          alder: null,
          bildeUrl,
          åpningslinje: openingLine || null,
          bursdagDato: null,
          relasjon: null,
          banner_theme: effectiveTheme,
          banner_custom_url: bannerCustomUrl,
        }
      });

      localStorage.setItem(`careboard_organizer_${res.slug}`, "true");
      setLocation(`/tavle/${res.slug}`);
    } catch (error) {
      console.error("Failed to create board", error);
      setIsSubmitting(false);
    }
  };

  const variants = {
    enter: { opacity: 0, scale: 0.98, filter: "blur(4px)" },
    center: { opacity: 1, scale: 1, filter: "blur(0px)" },
    exit: { opacity: 0, scale: 1.02, filter: "blur(4px)", position: "absolute" as const },
  };

  const displayName = name.trim();

  const previewBannerBg =
    bannerTheme === "custom" && bannerCustomPreview
      ? `url(${bannerCustomPreview})`
      : BANNER_THEMES[bannerTheme]?.backgroundImage ?? BANNER_THEMES.healing.backgroundImage;

  const photoImgStyle: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };

  /* ─────────────────────────────────────────────────
     Step 3: split-screen layout (early return)
  ───────────────────────────────────────────────── */
  if (step === 3) {
    const previewName = displayName || "Their name";
    const previewLine = openingLine.trim();

    const stepDots = (
      <div className="flex gap-2 items-center">
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <div
            key={i}
            className="h-2 rounded-full transition-all duration-700"
            style={{
              width: step >= i + 1 ? "32px" : "8px",
              background: step >= i + 1 ? "#6B8E8A" : "#D4C5BB",
            }}
          />
        ))}
      </div>
    );

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        style={{ fontFamily: "'Lora', serif", background: "#F7F3EF", minHeight: "100vh", width: "100%" }}
      >
        {/* ── MOBILE (<md) ─────────────────────────────── */}
        <div className="flex flex-col md:hidden min-h-screen">
          {/* Top bar */}
          <div
            className="px-5 pt-5 pb-4 flex justify-between items-center"
            style={{ borderBottom: "1px solid rgba(232,221,213,0.7)" }}
          >
            <button
              onClick={handleBack}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-sm"
              style={{ color: "#5A3723" }}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            {stepDots}
          </div>

          {/* Controls */}
          <div className="px-5 pt-5 pb-4 flex flex-col gap-5">
            <h2 className="text-2xl leading-tight" style={heading}>
              Make it feel like{" "}
              <span style={{ color: "#B07A60" }}>{previewName}</span>
            </h2>

            {/* 3-column preset grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
              {PRESET_ORDER.map(theme => {
                const t = BANNER_THEMES[theme];
                const isSelected = bannerTheme === theme;
                return (
                  <div key={theme} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div
                      onClick={() => handleBannerThemeChange(theme)}
                      style={{
                        position: "relative",
                        height: "90px",
                        borderRadius: "12px",
                        backgroundImage: t.backgroundImage,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        cursor: "pointer",
                        border: isSelected ? "2.5px solid #6B8E8A" : "2px solid transparent",
                        boxShadow: isSelected ? "0 4px 14px rgba(107,142,138,0.32)" : "0 1px 4px rgba(90,55,35,0.10)",
                        transform: isSelected ? "scale(1.04)" : "scale(1)",
                        transition: "transform 200ms ease, border-color 200ms, box-shadow 200ms",
                      }}
                    >
                      {isSelected && (
                        <div style={{
                          position: "absolute", top: "6px", right: "6px",
                          width: "20px", height: "20px", borderRadius: "50%",
                          background: "#6B8E8A", color: "white",
                          fontSize: "11px", fontWeight: 700,
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>✓</div>
                      )}
                    </div>
                    <span style={{ ...lora, fontSize: "11px", textAlign: "center", color: "#5A3723" }}>{t.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Full-width custom upload card */}
            <div
              onClick={() => bannerFileInputRef.current?.click()}
              style={{
                position: "relative",
                height: "72px",
                borderRadius: "12px",
                cursor: "pointer",
                backgroundImage: bannerCustomPreview ? `url(${bannerCustomPreview})` : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
                background: bannerCustomPreview ? undefined : "#F5F8F5",
                border: bannerTheme === "custom" ? "2.5px solid #6B8E8A" : "2px dashed #8FAF8A",
                boxShadow: bannerTheme === "custom" ? "0 4px 14px rgba(107,142,138,0.32)" : "0 1px 4px rgba(90,55,35,0.06)",
                display: "flex", alignItems: "center", justifyContent: "center", gap: "10px",
                transition: "border-color 200ms, box-shadow 200ms",
              }}
            >
              {!bannerCustomPreview && (
                <>
                  <ImagePlus style={{ width: "18px", height: "18px", color: "#8FAF8A", flexShrink: 0 }} />
                  <span style={{ ...loraDempt, fontSize: "13px" }}>Upload your own image</span>
                </>
              )}
              {bannerTheme === "custom" && (
                <div style={{
                  position: "absolute", top: "6px", right: "6px",
                  width: "20px", height: "20px", borderRadius: "50%",
                  background: "#6B8E8A", color: "white", fontSize: "11px", fontWeight: 700,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>✓</div>
              )}
            </div>

            {/* Name input */}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ ...loraDempt, fontSize: "12px" }}>Their name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Their name"
                className="w-full rounded-xl focus:outline-none transition-colors"
                style={{ ...lora, border: "1px solid rgba(212,165,160,0.4)", background: "white", padding: "10px 16px", fontSize: "15px", borderRadius: "12px" }}
              />
            </div>

            {/* Opening line */}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ ...loraDempt, fontSize: "12px" }}>Opening line for the board</label>
              <textarea
                value={openingLine}
                onChange={e => setOpeningLine(e.target.value.slice(0, 140))}
                placeholder="A few words for their board..."
                rows={3}
                className="w-full focus:outline-none transition-colors resize-none"
                style={{ ...lora, fontStyle: "italic", border: "1px solid rgba(212,165,160,0.4)", background: "white", padding: "10px 16px", fontSize: "14px", borderRadius: "12px" }}
              />
            </div>

            <Button
              onClick={() => handleSubmit()}
              disabled={isSubmitting || name.trim().length < 2}
              className="w-full"
              style={tealbtn}
            >
              {isSubmitting ? "Creating board..." : "Looks perfect →"}
            </Button>
            <button
              onClick={() => handleSubmit("healing")}
              disabled={isSubmitting}
              style={{ ...loraDempt, fontSize: "12px", color: "#8FAF8A", textAlign: "center", textDecoration: "underline", textUnderlineOffset: "3px" }}
            >
              Skip — use default banner →
            </button>
          </div>

          {/* Compact preview: 180px, banner + photo + name */}
          <div
            className="mx-5 mb-8 rounded-2xl overflow-hidden"
            style={{
              height: "180px",
              boxShadow: "0 4px 20px rgba(90,55,35,0.15)",
              border: "1px solid rgba(255,255,255,0.6)",
              position: "relative",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                backgroundImage: previewBannerBg,
                backgroundSize: "cover",
                backgroundPosition: "center",
                opacity: bannerFading ? 0 : 1,
                transition: "opacity 150ms ease",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.08)" }} />
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  width: "64px",
                  height: "64px",
                  borderRadius: "50%",
                  border: "2px solid white",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                  overflow: "hidden",
                  background: "rgba(255,255,255,0.5)",
                }}
              >
                {imagePreview
                  ? <img src={imagePreview} alt="" style={photoImgStyle} />
                  : <img src={getAssetUrl("images/wreath.png")} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", opacity: 0.6 }} />
                }
              </div>
              <span
                style={{
                  ...heading,
                  position: "relative",
                  zIndex: 1,
                  color: "white",
                  fontSize: "18px",
                  marginTop: "8px",
                  textShadow: "0 1px 4px rgba(0,0,0,0.3)",
                }}
              >
                {previewName}
              </span>
            </div>
          </div>

          <input
            type="file"
            ref={bannerFileInputRef}
            onChange={handleBannerFileChange}
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
          />
        </div>

        {/* ── DESKTOP (md+): 2-column split, 100vh, no scroll ─── */}
        <div className="hidden md:flex" style={{ height: "100vh", overflow: "hidden" }}>

          {/* Left 40%: controls */}
          <div
            style={{
              width: "40%",
              height: "100%",
              overflowY: "auto",
              borderRight: "1px solid rgba(232,221,213,0.7)",
              background: "#F7F3EF",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Top bar */}
            <div
              style={{
                padding: "28px 36px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexShrink: 0,
              }}
            >
              <button
                onClick={handleBack}
                className="flex items-center justify-center rounded-full bg-white shadow-sm hover:bg-white/80 transition-colors"
                style={{ width: "40px", height: "40px", color: "#5A3723" }}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              {stepDots}
            </div>

            {/* Content */}
            <div
              style={{
                padding: "0 36px 40px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
                flex: 1,
              }}
            >
              <h2 style={{ ...heading, fontSize: "28px", lineHeight: "1.25", margin: 0 }}>
                Make it feel like{" "}
                <span style={{ color: "#B07A60" }}>{previewName}</span>
              </h2>

              {/* 3-column preset grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
                {PRESET_ORDER.map(theme => {
                  const t = BANNER_THEMES[theme];
                  const isSelected = bannerTheme === theme;
                  return (
                    <div key={theme} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div
                        onClick={() => handleBannerThemeChange(theme)}
                        style={{
                          position: "relative",
                          height: "90px",
                          borderRadius: "12px",
                          backgroundImage: t.backgroundImage,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                          cursor: "pointer",
                          border: isSelected ? "2.5px solid #6B8E8A" : "2px solid transparent",
                          boxShadow: isSelected ? "0 4px 14px rgba(107,142,138,0.32)" : "0 1px 4px rgba(90,55,35,0.10)",
                          transform: isSelected ? "scale(1.04)" : "scale(1)",
                          transition: "transform 200ms ease, border-color 200ms, box-shadow 200ms",
                        }}
                      >
                        {isSelected && (
                          <div style={{
                            position: "absolute", top: "6px", right: "6px",
                            width: "20px", height: "20px", borderRadius: "50%",
                            background: "#6B8E8A", color: "white",
                            fontSize: "11px", fontWeight: 700,
                            display: "flex", alignItems: "center", justifyContent: "center",
                          }}>✓</div>
                        )}
                      </div>
                      <span style={{ ...lora, fontSize: "11px", textAlign: "center", color: "#5A3723" }}>{t.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Full-width custom upload card */}
              <div
                onClick={() => bannerFileInputRef.current?.click()}
                style={{
                  position: "relative",
                  height: "72px",
                  borderRadius: "12px",
                  cursor: "pointer",
                  backgroundImage: bannerCustomPreview ? `url(${bannerCustomPreview})` : undefined,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  background: bannerCustomPreview ? undefined : "#F5F8F5",
                  border: bannerTheme === "custom" ? "2.5px solid #6B8E8A" : "2px dashed #8FAF8A",
                  boxShadow: bannerTheme === "custom" ? "0 4px 14px rgba(107,142,138,0.32)" : "0 1px 4px rgba(90,55,35,0.06)",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "10px",
                  transition: "border-color 200ms, box-shadow 200ms",
                }}
              >
                {!bannerCustomPreview && (
                  <>
                    <ImagePlus style={{ width: "18px", height: "18px", color: "#8FAF8A", flexShrink: 0 }} />
                    <span style={{ ...loraDempt, fontSize: "13px" }}>Upload your own image</span>
                  </>
                )}
                {bannerTheme === "custom" && (
                  <div style={{
                    position: "absolute", top: "6px", right: "6px",
                    width: "20px", height: "20px", borderRadius: "50%",
                    background: "#6B8E8A", color: "white", fontSize: "11px", fontWeight: 700,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>✓</div>
                )}
              </div>

              <input
                type="file"
                ref={bannerFileInputRef}
                onChange={handleBannerFileChange}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
              />

              {/* Name input */}
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ ...loraDempt, fontSize: "12px" }}>Their name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Their name"
                  className="w-full focus:outline-none transition-colors"
                  style={{ ...lora, border: "1px solid rgba(212,165,160,0.4)", background: "white", padding: "10px 16px", fontSize: "15px", borderRadius: "12px" }}
                />
              </div>

              {/* Opening line */}
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ ...loraDempt, fontSize: "12px" }}>Opening line for the board</label>
                <div style={{ position: "relative" }}>
                  <textarea
                    value={openingLine}
                    onChange={e => setOpeningLine(e.target.value.slice(0, 140))}
                    placeholder="A few words for their board..."
                    rows={3}
                    className="w-full focus:outline-none transition-colors resize-none"
                    style={{ ...lora, fontStyle: "italic", border: "1px solid rgba(212,165,160,0.4)", background: "white", padding: "10px 16px", fontSize: "14px", borderRadius: "12px" }}
                  />
                  {openingLine.length >= 110 && (
                    <span style={{ ...lora, fontSize: "11px", color: openingLine.length >= 135 ? "#C84040" : "#8B7B70", position: "absolute", bottom: "10px", right: "12px" }}>
                      {140 - openingLine.length}
                    </span>
                  )}
                </div>
              </div>

              {/* Submit + skip */}
              <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "12px", paddingTop: "8px" }}>
                <Button
                  onClick={() => handleSubmit()}
                  disabled={isSubmitting || name.trim().length < 2}
                  size="lg"
                  className="w-full"
                  style={tealbtn}
                >
                  {isSubmitting ? "Creating board..." : "Looks perfect →"}
                </Button>
                <button
                  onClick={() => handleSubmit("healing")}
                  disabled={isSubmitting}
                  style={{ ...loraDempt, fontSize: "12px", color: "#8FAF8A", textDecoration: "underline", textUnderlineOffset: "3px", textAlign: "center" }}
                  className="opacity-70 hover:opacity-100 transition-opacity"
                >
                  Skip — use default banner →
                </button>
              </div>
            </div>
          </div>

          {/* Right 60%: live preview */}
          <div
            style={{
              width: "60%",
              height: "100%",
              background: "#EDE8E3",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "20px",
              overflow: "hidden",
            }}
          >
            <p style={{ ...loraDempt, fontSize: "12px" }}>This is what your guests will see</p>

            {/* Phone frame */}
            <div
              style={{
                width: "260px",
                borderRadius: "32px",
                border: "7px solid #222",
                background: "white",
                boxShadow: "0 24px 60px rgba(0,0,0,0.25), 0 8px 24px rgba(0,0,0,0.12)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {/* Banner */}
              <div
                style={{
                  height: "160px",
                  backgroundImage: previewBannerBg,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  opacity: bannerFading ? 0 : 1,
                  transition: "opacity 150ms ease",
                  position: "relative",
                  flexShrink: 0,
                }}
              >
                <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.05)" }} />
                {/* Photo circle: centered, protruding below banner */}
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    transform: "translateX(-50%)",
                    bottom: "-36px",
                    width: "72px",
                    height: "72px",
                    borderRadius: "50%",
                    border: "3px solid white",
                    boxShadow: "0 2px 10px rgba(0,0,0,0.18)",
                    overflow: "hidden",
                    background: "rgba(255,255,255,0.5)",
                    zIndex: 2,
                  }}
                >
                  {imagePreview
                    ? <img src={imagePreview} alt="" style={photoImgStyle} />
                    : <img src={getAssetUrl("images/wreath.png")} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", opacity: 0.6 }} />
                  }
                </div>
              </div>

              {/* Content below banner */}
              <div style={{ paddingTop: "44px", paddingBottom: "20px", paddingLeft: "16px", paddingRight: "16px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                <h3 style={{ ...heading, fontSize: "20px", color: "#2A1A0E", textAlign: "center", margin: 0 }}>
                  {previewName}
                </h3>
                {previewLine && (
                  <p style={{ ...loraDempt, fontSize: "11px", color: "#6B5A50", lineHeight: "1.55", textAlign: "center", margin: 0 }}>
                    {previewLine}
                  </p>
                )}
                {/* Placeholder message cards */}
                <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
                  <div style={{ width: "100%", height: "44px", borderRadius: "12px", background: "#F5F0EB" }} />
                  <div style={{ width: "80%", height: "44px", borderRadius: "12px", background: "#F5F0EB" }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  /* ─────────────────────────────────────────────────
     Steps 1 & 2: unchanged layout
  ───────────────────────────────────────────────── */
  return (
    <PageWrapper className="items-center justify-center p-6 sm:p-12 relative overflow-hidden">

      {/* Back + progress */}
      <div className="absolute top-8 left-0 w-full px-8 flex justify-between items-center z-20 max-w-4xl mx-auto left-1/2 -translate-x-1/2">
        <button
          onClick={handleBack}
          className={`w-12 h-12 flex items-center justify-center rounded-full bg-card hover:bg-white shadow-warm-sm transition-all duration-300 text-muted-foreground hover:text-foreground ${step === 1 ? "opacity-0 pointer-events-none" : "opacity-100"}`}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="flex gap-2">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-700 ${step >= i + 1 ? "w-8 bg-primary" : "w-2 bg-muted"}`}
            />
          ))}
        </div>
      </div>

      <div className="w-full max-w-lg mx-auto relative min-h-[500px] flex items-center justify-center">
        <AnimatePresence mode="wait">

          {/* ── Step 1: Name + opening line ── */}
          {step === 1 && (
            <motion.div
              key="step1"
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.7, ease: "easeInOut" }}
              className="w-full space-y-7"
            >
              <div className="space-y-2">
                <AnimatePresence mode="wait">
                  {displayName.length === 0 ? (
                    <motion.h2
                      key="heading-default"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35 }}
                      className="text-4xl leading-tight"
                      style={heading}
                    >
                      Who are you creating this for?
                    </motion.h2>
                  ) : (
                    <motion.h2
                      key="heading-name"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35 }}
                      className="text-4xl leading-tight"
                      style={heading}
                    >
                      Creating a board for{" "}
                      <span style={{ color: "#B07A60" }}>{displayName}</span>
                    </motion.h2>
                  )}
                </AnimatePresence>
              </div>

              <div className="space-y-5 bg-card p-7 rounded-3xl shadow-warm-md border border-white">
                <div className="space-y-1.5">
                  <label className="text-sm text-foreground/70" style={lora}>Their name</label>
                  <input
                    autoFocus
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Their name"
                    className="w-full rounded-xl border border-[#D4A5A0]/40 bg-white px-4 py-3 text-base focus:outline-none focus:border-[#D4A5A0] transition-colors"
                    style={lora}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm text-foreground/70" style={lora}>
                    Write a line for {displayName || "their"}'s board
                  </label>
                  <div className="relative">
                    <textarea
                      value={openingLine}
                      onChange={e => setOpeningLine(e.target.value.slice(0, 140))}
                      placeholder={`e.g. ${displayName || "Amina"} is going through a difficult time and needs to feel your love. Add your message — she will open it when she is ready.`}
                      rows={4}
                      className="w-full rounded-xl border border-[#D4A5A0]/40 bg-white px-4 py-3 text-base focus:outline-none focus:border-[#D4A5A0] transition-colors resize-none"
                      style={{ ...lora, fontStyle: "italic" }}
                    />
                    {openingLine.length >= 110 && (
                      <span
                        className="absolute bottom-3 right-3 text-xs"
                        style={{ ...lora, color: openingLine.length >= 135 ? "#C84040" : "#8B7B70" }}
                      >
                        {140 - openingLine.length}
                      </span>
                    )}
                  </div>
                </div>

                <AnimatePresence>
                  {showHint && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.8 }}
                      style={{ ...loraDempt, fontSize: "13px", color: "#8FAF8A" }}
                    >
                      You do not need to explain everything. Just let people know she needs them. 🌿
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <p style={{ ...loraDempt, fontSize: "13px" }} className="text-center">
                This is their board — a private place where everyone who loves them gathers.
              </p>

              <div className="flex justify-center">
                <Button
                  onClick={handleNext}
                  disabled={name.trim().length < 2}
                  size="lg"
                  className="w-full min-w-[200px]"
                  style={tealbtn}
                >
                  Continue →
                </Button>
              </div>
            </motion.div>
          )}

          {/* ── Step 2: Photo ── */}
          {step === 2 && (
            <motion.div
              key="step2"
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.7, ease: "easeInOut" }}
              className="w-full space-y-8 text-center"
            >
              <div className="space-y-2">
                <h2 className="text-4xl leading-tight" style={heading}>
                  Add a photo of{" "}
                  <span style={{ color: "#B07A60" }}>{displayName}</span>
                </h2>
                <p style={{ ...loraDempt, fontSize: "15px" }}>
                  This is the first thing everyone sees when they open the board.
                </p>
              </div>

              {adjustingSrc ? (
                <div className="flex justify-center">
                  <CircularImageEditor
                    src={adjustingSrc}
                    onConfirm={handleEditorConfirm}
                    onCancel={handleEditorCancel}
                    size={256}
                  />
                </div>
              ) : (
                <>
                  <div className="flex justify-center">
                    <div
                      className="relative w-64 h-64 rounded-full border-4 border-dashed border-muted bg-card shadow-warm-md overflow-hidden group cursor-pointer"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {imagePreview ? (
                        <>
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-background/40 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <span style={{ ...lora, fontStyle: "italic", color: "white", fontSize: "14px" }}>Change photo</span>
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full p-4 flex items-center justify-center relative">
                          <img src={getAssetUrl("images/wreath.png")} alt="Wreath" className="w-full h-full object-contain opacity-60" />
                          <Camera className="absolute w-12 h-12 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />

                  <div className="flex justify-center gap-6">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      style={{ ...loraDempt, fontSize: "14px", textDecoration: "underline", textUnderlineOffset: "3px" }}
                    >
                      Choose from camera roll
                    </button>
                    <button
                      onClick={() => { if (fileInputRef.current) { fileInputRef.current.capture = "environment"; fileInputRef.current.click(); } }}
                      style={{ ...loraDempt, fontSize: "14px", textDecoration: "underline", textUnderlineOffset: "3px" }}
                    >
                      Take a photo
                    </button>
                  </div>

                  <p style={{ ...loraDempt, fontSize: "13px", color: "#8FAF8A" }}>
                    No photo? We have something beautiful ready. 🌿
                  </p>

                  <Button onClick={handleNext} size="lg" className="w-full" style={tealbtn}>
                    Continue →
                  </Button>
                </>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </PageWrapper>
  );
}
