import { useState, useRef } from "react";
import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageWrapper } from "@/components/page-wrapper";
import { useBursdagstavler, useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { Camera, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Contribute() {
  const [, params] = useRoute("/tavle/:slug/bidra");
  const slug = params?.slug;

  const { data: board, isLoading: boardLoading } = useGetTavle(slug || "", {
    query: { enabled: !!slug, queryKey: getGetTavleQueryKey(slug || "") }
  });

  const { addTile, uploadPhoto, getAIStarter } = useBursdagstavler();

  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isGettingAI, setIsGettingAI] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleTextareaFocus = async () => {
    if (message.trim() || isGettingAI) return;
    setIsGettingAI(true);
    try {
      const res = await getAIStarter.mutateAsync({
        data: { tileType: "hilsen", pasientNavn: board.pasientNavn }
      });
      setMessage(res.starter + " ");
      setTimeout(() => {
        if (textareaRef.current) {
          const len = textareaRef.current.value.length;
          textareaRef.current.setSelectionRange(len, len);
        }
      }, 0);
    } catch {
    } finally {
      setIsGettingAI(false);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setIsSubmitting(true);
    try {
      let bildeUrl: string | null = null;
      if (imageFile) {
        bildeUrl = await uploadPhoto(imageFile);
      }
      await addTile.mutateAsync({
        slug: slug!,
        data: {
          bidragsyterNavn: name,
          melding: message,
          tileType: "hilsen",
          bildeUrl,
          bildetekst: null,
        }
      });
      setIsSuccess(true);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setMessage("");
    setImageFile(null);
    setImagePreview(null);
    setIsSuccess(false);
  };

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
          <h2 className="text-4xl font-display">Din hilsen er lagt til! 🎉</h2>
          <p className="text-muted-foreground text-lg font-sans">
            Tusen takk for at du bidrar til å gjøre {board.pasientNavn}s dag spesiell.
          </p>
          <div className="pt-8 space-y-4">
            <Button onClick={resetForm} variant="outline" className="w-full">
              Legg til en ny hilsen
            </Button>
            <Button
              onClick={() => window.location.href = `${import.meta.env.BASE_URL}tavle/${slug}`}
              variant="ghost"
              className="w-full"
            >
              Gå til tavlen
            </Button>
          </div>
        </motion.div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper className="py-10 px-4 sm:px-6 max-w-lg mx-auto w-full bg-background">

      {/* Header */}
      <div className="text-center mb-8 space-y-2">
        <h1 className="text-4xl font-display text-foreground">
          Skriv en hilsen til {board.pasientNavn}
        </h1>
        <p className="text-muted-foreground font-sans text-base">
          Legg til et bilde og en melding på polaroidet ditt.
        </p>
      </div>

      {/* Name field — above the polaroid */}
      <div className="mb-8 space-y-2">
        <label className="text-sm font-sans font-medium ml-1 text-foreground/80">Ditt navn</label>
        <Input
          placeholder="f.eks. Bestemor"
          value={name}
          onChange={e => setName(e.target.value)}
          className="rounded-xl border-muted-foreground/30 focus:border-[#D4A5A0] bg-[#FAF8F5]"
        />
      </div>

      {/* Polaroid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ rotate: "1.3deg" }}
        className="relative mx-auto w-full max-w-sm"
      >
        {/* Washi tape — top right */}
        <WashiTape />

        {/* Polaroid frame */}
        <div
          className="relative bg-white rounded-sm overflow-hidden"
          style={{
            padding: "20px 20px 80px 20px",
            boxShadow: "4px 8px 24px rgba(90, 55, 35, 0.18), 0 2px 8px rgba(90, 55, 35, 0.10)",
          }}
        >
          {/* Image area */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="relative w-full cursor-pointer overflow-hidden group"
            style={{ aspectRatio: "1 / 1", background: "#F5EDE4" }}
          >
            {imagePreview ? (
              <>
                <img
                  src={imagePreview}
                  alt="Polaroid preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-sm font-medium flex items-center gap-2">
                    <Camera className="w-4 h-4" /> Bytt bilde
                  </span>
                </div>
              </>
            ) : (
              <>
                <BotanicalPlaceholder />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                  <span className="text-[#8B6B5E]/80 font-sans text-sm font-medium tracking-wide">
                    Last opp bilde
                  </span>
                </div>
                <p
                  className="absolute bottom-3 left-0 right-0 text-center text-[#8B6B5E]/60"
                  style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "12px" }}
                >
                  Trykk for å legge til et bilde
                </p>
              </>
            )}
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />

          {/* Polaroid text strip — 80px bottom */}
          <div
            className="absolute bottom-0 left-0 right-0 flex items-center justify-center"
            style={{ height: "80px", padding: "0 20px" }}
          >
            {isGettingAI ? (
              <AILoadingDot />
            ) : (
              <textarea
                ref={textareaRef}
                value={message}
                onChange={e => setMessage(e.target.value)}
                onFocus={handleTextareaFocus}
                placeholder="Trenger du hjelp med ordene? ✨"
                rows={2}
                className="w-full resize-none text-center leading-snug placeholder:text-[#A08070]/60"
                style={{
                  fontFamily: "'Caveat', cursive",
                  fontSize: "18px",
                  color: "#3D3530",
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  padding: 0,
                }}
              />
            )}
          </div>
        </div>
      </motion.div>

      {/* Submit button — below the polaroid */}
      <div className="mt-10">
        <Button
          onClick={handleSubmit}
          disabled={!name.trim() || isSubmitting}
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
          <span key={i} style={{ fontSize: "8px", lineHeight: 1 }}>♥</span>
        ))}
      </div>
    </div>
  );
}

function BotanicalPlaceholder() {
  return (
    <svg
      viewBox="0 0 300 300"
      className="absolute inset-0 w-full h-full"
      style={{ opacity: 0.55 }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="300" height="300" fill="#F5EDE4" />
      {/* Stem */}
      <path d="M150 260 Q148 200 150 150 Q152 100 148 60" stroke="#8B6B5E" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* Left branch */}
      <path d="M150 180 Q120 160 100 140" stroke="#8B6B5E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* Right branch */}
      <path d="M150 160 Q178 140 198 118" stroke="#8B6B5E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* Left leaves */}
      <ellipse cx="92" cy="132" rx="22" ry="12" fill="#C4A882" opacity="0.7" transform="rotate(-30 92 132)" />
      <ellipse cx="108" cy="148" rx="18" ry="10" fill="#D4BFA0" opacity="0.6" transform="rotate(-20 108 148)" />
      {/* Right leaves */}
      <ellipse cx="204" cy="112" rx="22" ry="11" fill="#C4A882" opacity="0.7" transform="rotate(20 204 112)" />
      <ellipse cx="185" cy="128" rx="16" ry="9" fill="#D4BFA0" opacity="0.6" transform="rotate(15 185 128)" />
      {/* Top flower */}
      <circle cx="150" cy="58" r="18" fill="#E8C8B8" opacity="0.8" />
      <circle cx="150" cy="58" r="10" fill="#D4A5A0" opacity="0.9" />
      {/* Small leaf sprouts */}
      <path d="M150 120 Q130 108 122 96" stroke="#8B6B5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="116" cy="90" rx="14" ry="8" fill="#C4A882" opacity="0.6" transform="rotate(-40 116 90)" />
      <path d="M150 100 Q168 88 174 76" stroke="#8B6B5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="178" cy="70" rx="14" ry="8" fill="#C4A882" opacity="0.6" transform="rotate(30 178 70)" />
      {/* Bottom small leaves */}
      <path d="M150 220 Q128 212 118 200" stroke="#8B6B5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="112" cy="196" rx="16" ry="8" fill="#D4BFA0" opacity="0.55" transform="rotate(-25 112 196)" />
      <path d="M150 210 Q172 200 182 190" stroke="#8B6B5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="186" cy="186" rx="14" ry="8" fill="#D4BFA0" opacity="0.55" transform="rotate(20 186 186)" />
    </svg>
  );
}

function AILoadingDot() {
  return (
    <div className="flex items-center justify-center w-full h-full">
      <motion.div
        animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
        style={{
          width: "12px",
          height: "12px",
          borderRadius: "50%",
          background: "#D4A5A0",
        }}
      />
    </div>
  );
}
