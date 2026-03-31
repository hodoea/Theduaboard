import { useState, useRef, useCallback, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageWrapper } from "@/components/page-wrapper";
import { useBursdagstavler, useGetTavle, addMineTileId } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CircularImageEditor, type ImageTransform } from "@/components/circular-image-editor";


/* ─── Camera frame icon ────────────────────────────────────────────── */
function CameraIcon() {
  return (
    <svg
      viewBox="0 0 72 60"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: 56, height: 48 }}
    >
      <rect
        x="6"
        y="17"
        width="60"
        height="39"
        rx="9"
        fill="#D4A5A0"
        fillOpacity="0.18"
        stroke="#D4A5A0"
        strokeWidth="2"
      />
      <rect
        x="24"
        y="9"
        width="24"
        height="12"
        rx="5"
        fill="#D4A5A0"
        fillOpacity="0.22"
        stroke="#D4A5A0"
        strokeWidth="1.5"
      />
      <circle
        cx="36"
        cy="36"
        r="12"
        fill="#D4A5A0"
        fillOpacity="0.12"
        stroke="#D4A5A0"
        strokeWidth="2"
      />
      <circle cx="36" cy="36" r="6" fill="#D4A5A0" fillOpacity="0.32" />
      <circle cx="55" cy="23" r="2.5" fill="#D4A5A0" fillOpacity="0.5" />
    </svg>
  );
}

/* ─── AI starter dropdown ──────────────────────────────────────────── */
function StarterDropdown({
  starters,
  loading,
  onSelect,
}: {
  starters: string[];
  loading: boolean;
  onSelect: (s: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.2 }}
      className="absolute bottom-full left-2 right-2 mb-2 bg-white rounded-xl overflow-hidden z-20"
      style={{
        boxShadow:
          "0 4px 24px rgba(90,55,35,0.12), 0 1px 6px rgba(90,55,35,0.08)",
        border: "1px solid rgba(212,165,160,0.25)",
      }}
    >
      {loading ? (
        <div className="flex items-center justify-center py-6 gap-2">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#D4A5A0",
              }}
              animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>
      ) : (
        starters.map((s, i) => (
          <button
            key={i}
            onClick={() => onSelect(s + " ")}
            className="w-full text-left px-4 py-2.5 hover:bg-[#FAF4F2] transition-colors"
            style={{
              fontFamily: "'Caveat', cursive",
              fontSize: "16px",
              color: "#3D3530",
              borderBottom:
                i < starters.length - 1
                  ? "1px solid rgba(212,165,160,0.18)"
                  : "none",
            }}
          >
            {s}
          </button>
        ))
      )}
    </motion.div>
  );
}

const FIXED_STARTERS = [
  "💛 Hvis jeg måtte beskrive deg i ett øyeblikk ville det være...",
  "🎈 Det morsomste minnet jeg har med deg er...",
  "💐 På denne spesielle dagen vil jeg at du skal vite at...",
];

/* ─── Main component ───────────────────────────────────────────────── */
export default function Contribute({ inlineSlug, onClose }: { inlineSlug?: string; onClose?: () => void } = {}) {
  const [, params] = useRoute("/tavle/:slug/bidra");
  const slug = inlineSlug || params?.slug;

  const { data: board, isLoading: boardLoading } = useGetTavle(slug || "", {
    query: { enabled: !!slug, queryKey: getGetTavleQueryKey(slug || "") },
  });

  const { addTile, uploadPhoto } = useBursdagstavler();

  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [isTextareaFocused, setIsTextareaFocused] = useState(false);
  const [imageState, setImageState] = useState<"default" | "uploaded">(
    "default",
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [adjustingSrc, setAdjustingSrc] = useState<string | null>(null);
  const [adjustingFile, setAdjustingFile] = useState<File | null>(null);
  const [imageTransform, setImageTransform] = useState<ImageTransform | null>(null);
  const imageAreaRef = useRef<HTMLDivElement>(null);
  const [imageAreaSize, setImageAreaSize] = useState(256);

  const [nameError, setNameError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showStarters, setShowStarters] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, []);

  useEffect(() => { autoResize(); }, [message, autoResize]);

  useEffect(() => {
    if (imageAreaRef.current) {
      setImageAreaSize(imageAreaRef.current.offsetWidth);
    }
  }, [imageState]);

  if (boardLoading || !board) {
    return (
      <PageWrapper className="items-center justify-center bg-card">
        <div className="w-12 h-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </PageWrapper>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAdjustingSrc(URL.createObjectURL(file));
      setAdjustingFile(file);
      e.target.value = "";
    }
  };

  const handleEditorConfirm = (transform: ImageTransform) => {
    if (!adjustingFile || !adjustingSrc) return;
    setImageFile(adjustingFile);
    setImagePreview(adjustingSrc);
    setImageTransform(transform);
    setImageState("uploaded");
    setAdjustingSrc(null);
    setAdjustingFile(null);
  };

  const handleEditorCancel = () => {
    setAdjustingSrc(null);
    setAdjustingFile(null);
  };

  const handleShowStarters = () => {
    setShowStarters(s => !s);
  };

  const handleSelectStarter = (s: string) => {
    setMessage(prev => prev + (prev.trim() ? " " : "") + s);
    setShowStarters(false);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const len = textareaRef.current.value.length;
        textareaRef.current.setSelectionRange(len, len);
      }
    }, 0);
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    setIsSubmitting(true);
    try {
      let bildeUrl: string | null = null;
      if (imageState === "uploaded" && imageFile) {
        bildeUrl = await uploadPhoto(imageFile);
      }
      const newTile = await addTile.mutateAsync({
        slug: slug!,
        data: {
          bidragsyterNavn: name,
          melding: message,
          tileType: "hilsen",
          bildeUrl,
          bildetekst: null,
          tileIllustrasjon: null,
        },
      });
      if (newTile?.id) {
        addMineTileId(newTile.id);
      }
      setIsSuccess(true);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setName("");
    setMessage("");
    setImageFile(null);
    setImagePreview(null);
    setImageState("default");
    setImageTransform(null);
    setAdjustingSrc(null);
    setAdjustingFile(null);
    setNameError(false);
    setIsSuccess(false);
    setShowStarters(false);
  };

  if (adjustingSrc) {
    return (
      <PageWrapper className="items-center justify-center p-6 bg-card">
        <CircularImageEditor
          src={adjustingSrc}
          onConfirm={handleEditorConfirm}
          onCancel={handleEditorCancel}
          size={256}
          maskType="rectangle"
        />
      </PageWrapper>
    );
  }

  if (isSuccess) {
    return (
      <PageWrapper className="items-center justify-center p-6 bg-card">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="text-center max-w-md space-y-8"
        >
          <div className="w-24 h-24 rounded-full bg-accent/20 text-accent mx-auto flex items-center justify-center mb-6">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <h2 className="text-4xl font-display">Din hilsen er lagt til!</h2>
          <p className="text-muted-foreground text-lg font-sans">
            Tusen takk for at du bidrar til å gjøre {board.pasientNavn}s dag
            spesiell.
          </p>
          <div className="pt-8 space-y-4">
            <Button
              onClick={() =>
                onClose
                  ? onClose()
                  : (window.location.href = `${import.meta.env.BASE_URL}tavle/${slug}`)
              }
              variant="outline"
              className="w-full"
            >
              Vis bursdagstavlen.
            </Button>
            <Button onClick={resetForm} variant="ghost" className="w-full">
              Legg til ny hilsen.
            </Button>
          </div>
        </motion.div>
      </PageWrapper>
    );
  }

  const navn = board.pasientNavn;
  const age: number | null = board.alder ?? null;

  return (
    <PageWrapper className="py-10 px-4 sm:px-6 max-w-2xl mx-auto w-full bg-background">
      {/* Back link */}
      <div className="mb-6">
        {onClose ? (
          <button
            onClick={onClose}
            style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "13px" }}
            className="text-[#C4A69D] hover:text-[#B8928A] transition-colors"
          >
            ← Se tavlen til {board.pasientNavn}
          </button>
        ) : (
          <Link
            href={`/tavle/${board.slug}`}
            style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "13px" }}
            className="text-[#C4A69D] hover:text-[#B8928A] transition-colors"
          >
            ← Se tavlen til {board.pasientNavn}
          </Link>
        )}
      </div>
      {/* Header */}
      <div className="text-center mb-8 space-y-2">
        <h1 className="text-4xl font-display font-bold text-foreground">
          Hurra! {navn} fyller {age !== null ? `${age} år` : "år"} 🎂
        </h1>
        <p className="text-muted-foreground text-base" style={{ fontFamily: "'Lora', serif", fontStyle: "italic" }}>
          Her er en liten hjemmelaget bursdagstavle for {navn} — legg igjen en hilsen eller et bilde sammen med oss, så lager vi en vakker kollasje fra alle som er glad i {navn}.
        </p>
      </div>

      {/* Name field */}
      <div className="mb-8 space-y-2">
        <label className="text-sm font-sans font-medium ml-1 text-foreground/80">
          Ditt navn
        </label>
        <Input
          placeholder="skriv navnet ditt her"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError(false);
          }}
          className={`rounded-xl bg-[#FAF8F5] transition-colors duration-200 ${nameError ? "border-[#D4A5A0] border-2 focus:border-[#D4A5A0]" : "border-muted-foreground/30 focus:border-[#D4A5A0]"}`}
        />
        <AnimatePresence>
          {nameError && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="ml-1 text-sm italic font-serif text-[#D4A5A0]"
            >
              Skriv navnet ditt for å gå videre
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Polaroid */}
      <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{ rotate: "1.3deg" }}
          className="relative mx-auto w-full"
        >
          <WashiTape />

          {/* Polaroid frame */}
          <div
            className="relative bg-white rounded-sm"
            style={{
              boxShadow:
                "4px 8px 24px rgba(90,55,35,0.18), 0 2px 8px rgba(90,55,35,0.10)",
              padding: "16px 16px 20px 16px",
            }}
          >
            {/* 60/40 split — column on mobile, row on desktop */}
            <div className="flex flex-col sm:flex-row">
              {/* LEFT — 40% image area */}
              <div
                ref={imageAreaRef}
                className="relative w-full sm:w-[40%] flex-shrink-0 overflow-hidden"
                style={{
                  background: "#F5EDE4",
                  minHeight: "200px",
                  aspectRatio: "1/1",
                }}
                onClick={() =>
                  imageState !== "uploaded" && fileInputRef.current?.click()
                }
              >
                {imageState === "uploaded" && imagePreview ? (
                  /* Uploaded image */
                  <div
                    className="absolute inset-0 cursor-pointer group"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                  >
                    <img
                      src={imagePreview}
                      alt="Polaroid"
                      style={imageTransform ? {
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: `translate(calc(-50% + ${imageTransform.x * imageAreaSize}px), calc(-50% + ${imageTransform.y * imageAreaSize}px)) scale(${imageTransform.scale})`,
                        transformOrigin: "center center",
                        minWidth: "100%",
                        minHeight: "100%",
                        objectFit: "contain",
                      } : undefined}
                      className={imageTransform ? "" : "w-full h-full object-cover"}
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span
                        className="text-white text-sm"
                        style={{
                          fontFamily: "'Lora', serif",
                          fontStyle: "italic",
                        }}
                      >
                        Bytt bilde
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setImagePreview(null);
                        setImageFile(null);
                        setImageTransform(null);
                        setImageState("default");
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      style={{
                        position: "absolute",
                        top: "8px",
                        right: "8px",
                        width: "28px",
                        height: "28px",
                        borderRadius: "50%",
                        background: "#FAF3EC",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 0,
                      }}
                      aria-label="Fjern bilde"
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <line x1="2" y1="2" x2="12" y2="12" stroke="#C8A09A" strokeWidth="2" strokeLinecap="round"/>
                        <line x1="12" y1="2" x2="2" y2="12" stroke="#C8A09A" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </button>
                  </div>
                ) : (
                  /* Default: camera icon + text */
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 cursor-pointer select-none">
                    <CameraIcon />
                    <p
                      style={{
                        fontFamily: "'Lora', serif",
                        fontStyle: "italic",
                        fontSize: "13px",
                        color: "#8B6B5E",
                        opacity: 0.75,
                      }}
                    >
                      Last opp bilde
                    </p>
                    <p
                      style={{
                        fontFamily: "'Lora', serif",
                        fontStyle: "italic",
                        fontSize: "11px",
                        color: "#8B6B5E",
                        opacity: 0.5,
                      }}
                    >
                      (valgfritt)
                    </p>
                  </div>
                )}
              </div>

              {/* RIGHT — 60% lined text area */}
              <div
                className="relative w-full sm:w-[60%] flex flex-col"
                style={{ background: "white", minHeight: "200px", overflow: "hidden" }}
                onClick={() => textareaRef.current?.focus()}
              >
                {/* Horizontal ruled lines — enough to cover any expansion */}
                {Array.from({ length: 20 }).map((_, i) => (
                  <div
                    key={i}
                    className="absolute left-3 right-3 pointer-events-none"
                    style={{
                      top: `${62 + i * 44}px`,
                      height: "1px",
                      background:
                        "linear-gradient(to right, transparent, rgba(212,165,160,0.55) 15%, rgba(212,165,160,0.65) 50%, rgba(212,165,160,0.55) 85%, transparent)",
                    }}
                  />
                ))}

                {/* Placeholder with blinking cursor */}
                {!message && !isTextareaFocused && (
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      top: "26px",
                      left: "16px",
                      right: "16px",
                      textAlign: "left",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'Lora', serif",
                        fontStyle: "italic",
                        fontSize: "13px",
                        color: "#8B6B5E",
                        opacity: 0.55,
                      }}
                    >
                      Legg igjen en melding...
                    </span>
                    <span
                      className="blinking-cursor"
                      style={{
                        marginLeft: "2px",
                        fontFamily: "'Lora', serif",
                        fontSize: "14px",
                        color: "#8B6B5E",
                        opacity: 0.55,
                      }}
                    >
                      |
                    </span>
                  </div>
                )}

                {/* Textarea — auto-expanding, lined paper via CSS background */}
                <textarea
                  ref={textareaRef}
                  value={message}
                  onChange={(e) => { setMessage(e.target.value); autoResize(); }}
                  onFocus={() => setIsTextareaFocused(true)}
                  onBlur={() => setIsTextareaFocused(false)}
                  style={{
                    display: "block",
                    width: "100%",
                    minHeight: `${62 + 4 * 44}px`,
                    fontFamily: "'Caveat', cursive",
                    fontSize: "18px",
                    color: "#3D3530",
                    backgroundColor: "transparent",
                    border: "none",
                    outline: "none",
                    resize: "none",
                    lineHeight: "44px",
                    paddingTop: "18px",
                    paddingLeft: "12px",
                    paddingRight: "12px",
                    paddingBottom: "16px",
                    overflowY: "hidden",
                    textAlign: "left",
                    verticalAlign: "top",
                  }}
                />

                {/* AI starters link */}
                <div
                  className="relative"
                  style={{ textAlign: "center", padding: "8px 0 12px" }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShowStarters();
                    }}
                    style={{
                      fontFamily: "'Lora', serif",
                      fontStyle: "italic",
                      fontSize: "13px",
                      color: "#C4955A",
                      textDecoration: "underline",
                      textUnderlineOffset: "3px",
                    }}
                  >
                    Eller finn de første ordene her
                  </button>

                  <AnimatePresence>
                    {showStarters && (
                      <StarterDropdown
                        starters={FIXED_STARTERS}
                        loading={false}
                        onSelect={handleSelectStarter}
                      />
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />

      {/* Submit */}
      <div className="mt-10">
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting}
          size="lg"
          className="w-full text-lg h-14 shadow-warm-lg"
        >
          {isSubmitting ? "Sender kjærlighet..." : "Legg til hilsen"}
        </Button>
      </div>
    </PageWrapper>
  );
}

function WashiTape() {
  return (
    <div
      className="absolute z-10"
      style={{ top: "-10px", right: "24px", transform: "rotate(-2deg)" }}
    >
      <div
        style={{
          width: "48px",
          height: "28px",
          background: "#C4955A",
          opacity: 0.85,
          borderRadius: "2px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: "2px",
          padding: "4px",
        }}
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} style={{ fontSize: "8px", lineHeight: 1 }}>
            ♥
          </span>
        ))}
      </div>
    </div>
  );
}
