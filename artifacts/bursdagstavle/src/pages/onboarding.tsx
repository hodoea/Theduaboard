import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/page-wrapper";
import { useBursdagstavler } from "@/hooks/use-bursdag";
import { getAssetUrl } from "@/lib/utils";
import { ChevronLeft, Camera, Upload, ImagePlus } from "lucide-react";
import { CircularImageEditor, type ImageTransform } from "@/components/circular-image-editor";

type BannerTheme = "cream" | "pink" | "green" | "custom";

const BASE = import.meta.env.BASE_URL;

const BANNER_THEMES: Record<string, { label: string; backgroundImage: string }> = {
  cream: { label: "Cream",  backgroundImage: `url(${BASE}images/banner-cream.png)` },
  pink:  { label: "Pink",   backgroundImage: `url(${BASE}images/banner-pink.png)`  },
  green: { label: "Yellow", backgroundImage: `url(${BASE}images/banner-green.png)` },
};

const TOTAL_STEPS = 3;

const heading = { fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", fontStyle: "italic" };
const lora = { fontFamily: "'Lora', serif" };
const loraDempt = { fontFamily: "'Lora', serif", fontStyle: "italic", color: "#8B7B70" };
const tealbtn = { background: "#6B8E8A", borderColor: "#6B8E8A" };

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const { createBoard, uploadPhoto } = useBursdagstavler();

  // Step 1 fields
  const [name, setName] = useState("");
  const [openingLine, setOpeningLine] = useState("");
  const [showHint, setShowHint] = useState(false);

  // Step 2 fields
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [adjustingSrc, setAdjustingSrc] = useState<string | null>(null);
  const [adjustingFile, setAdjustingFile] = useState<File | null>(null);
  const [imageTransform, setImageTransform] = useState<ImageTransform | null>(null);

  // Step 3 fields
  const [bannerTheme, setBannerTheme] = useState<BannerTheme>("cream");
  const [bannerCustomFile, setBannerCustomFile] = useState<File | null>(null);
  const [bannerCustomPreview, setBannerCustomPreview] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerFileInputRef = useRef<HTMLInputElement>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hint fades in after 3 seconds on step 1
  useEffect(() => {
    if (step === 1) {
      hintTimer.current = setTimeout(() => setShowHint(true), 3000);
    }
    return () => { if (hintTimer.current) clearTimeout(hintTimer.current); };
  }, [step]);

  const handleNext = () => {
    if (step < TOTAL_STEPS) setStep(s => s + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(s => s - 1);
  };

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

  const handleEditorConfirm = (transform: ImageTransform) => {
    if (!adjustingFile || !adjustingSrc) return;
    setImageFile(adjustingFile);
    setImagePreview(adjustingSrc);
    setImageTransform(transform);
    setAdjustingSrc(null);
    setAdjustingFile(null);
  };

  const handleEditorCancel = () => {
    setAdjustingSrc(null);
    setAdjustingFile(null);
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
          bildejustering: imageTransform ?? undefined,
          åpningslinje: openingLine || null,
          bursdagDato: null,
          relasjon: null,
          banner_theme: effectiveTheme,
          banner_custom_url: bannerCustomUrl,
        }
      });

      localStorage.setItem(`careboard_organizer_${res.slug}`, "true");
      setLocation(`/bekreftelse/${res.slug}`);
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
                {/* Name field */}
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

                {/* Opening line */}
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
                            style={imageTransform ? {
                              position: "absolute",
                              top: "50%",
                              left: "50%",
                              transform: `translate(calc(-50% + ${imageTransform.x * 256}px), calc(-50% + ${imageTransform.y * 256}px)) scale(${imageTransform.scale})`,
                              transformOrigin: "center center",
                              minWidth: "100%",
                              minHeight: "100%",
                              objectFit: "contain",
                            } : undefined}
                            className={imageTransform ? "" : "w-full h-full object-cover"}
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

          {/* ── Step 3: Banner ── */}
          {step === 3 && (
            <motion.div
              key="step3"
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.7, ease: "easeInOut" }}
              className="w-full space-y-8 text-center"
            >
              <div className="space-y-2">
                <h2 className="text-4xl leading-tight" style={heading}>
                  Choose a background for{" "}
                  <span style={{ color: "#B07A60" }}>{displayName}</span>'s board
                </h2>
                <p style={{ ...loraDempt, fontSize: "15px" }}>
                  Pick the one that feels most like them — or upload your own.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {(["cream", "pink", "green"] as BannerTheme[]).map((theme) => {
                  const t = BANNER_THEMES[theme];
                  const isSelected = bannerTheme === theme;
                  return (
                    <div key={theme} className="flex flex-col items-center gap-2 cursor-pointer" onClick={() => setBannerTheme(theme)}>
                      <div
                        className="w-full rounded-xl overflow-hidden transition-all duration-200"
                        style={{
                          height: "160px",
                          backgroundImage: t.backgroundImage,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                          border: isSelected ? "2px solid #6B8E8A" : "2px solid transparent",
                          boxShadow: isSelected ? "0 4px 16px rgba(107,142,138,0.25)" : "0 2px 8px rgba(90,55,35,0.10)",
                          outline: isSelected ? "2px solid #6B8E8A" : "none",
                          outlineOffset: "2px",
                        }}
                      />
                      <span style={{ ...lora, fontSize: "13px", color: "#5A3723" }}>{t.label}</span>
                    </div>
                  );
                })}

                <div className="flex flex-col items-center gap-2 cursor-pointer" onClick={() => bannerFileInputRef.current?.click()}>
                  <div
                    className="w-full rounded-xl overflow-hidden transition-all duration-200 flex flex-col items-center justify-center gap-1.5 relative"
                    style={{
                      height: "160px",
                      border: bannerTheme === "custom" ? "2px solid #6B8E8A" : "2px dashed #8FAF8A",
                      boxShadow: bannerTheme === "custom" ? "0 4px 16px rgba(107,142,138,0.25)" : "0 2px 8px rgba(90,55,35,0.06)",
                      background: bannerCustomPreview ? "transparent" : "#F5F8F5",
                      outline: bannerTheme === "custom" ? "2px solid #6B8E8A" : "none",
                      outlineOffset: "2px",
                    }}
                  >
                    {bannerCustomPreview ? (
                      <img src={bannerCustomPreview} alt="Custom banner" className="absolute inset-0 w-full h-full object-cover" />
                    ) : (
                      <>
                        <ImagePlus className="w-6 h-6" style={{ color: "#8FAF8A" }} />
                        <span style={{ ...loraDempt, fontSize: "12px" }}>Upload your own</span>
                        <span style={{ ...lora, fontSize: "11px", color: "#9FAF9A" }}>Photo or Canva export</span>
                        <a
                          href="https://canva.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          style={{ ...loraDempt, fontSize: "11px", color: "#7A9F7A", marginTop: "2px" }}
                        >
                          Design in Canva →
                        </a>
                      </>
                    )}
                  </div>
                  <span style={{ ...lora, fontSize: "13px", color: "#5A3723" }}>Custom</span>
                  <input
                    type="file"
                    ref={bannerFileInputRef}
                    onChange={handleBannerFileChange}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                  />
                </div>
              </div>

              <button
                onClick={() => handleSubmit("cream")}
                style={{ ...loraDempt, fontSize: "12px", color: "#8FAF8A" }}
                className="underline underline-offset-2 opacity-70 hover:opacity-100 transition-opacity"
                disabled={isSubmitting}
              >
                Skip — use default banner →
              </button>

              <Button onClick={() => handleSubmit()} disabled={isSubmitting} size="lg" className="w-full sm:w-auto min-w-[240px]" style={tealbtn}>
                {isSubmitting ? "Creating board..." : "Looks perfect →"}
              </Button>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </PageWrapper>
  );
}
