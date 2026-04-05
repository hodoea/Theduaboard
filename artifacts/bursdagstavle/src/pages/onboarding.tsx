import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageWrapper } from "@/components/page-wrapper";
import { useBursdagstavler } from "@/hooks/use-bursdag";
import { getAssetUrl } from "@/lib/utils";
import { ChevronLeft, Camera, Upload, CalendarHeart, ImagePlus } from "lucide-react";
import { CircularImageEditor, type ImageTransform } from "@/components/circular-image-editor";

type BannerTheme = "navy" | "rose" | "sky" | "custom";

const BANNER_THEMES: Record<string, { label: string; background: string; color: string }> = {
  navy: {
    label: "Classic",
    background: "linear-gradient(135deg, #1B2E5E 0%, #2C4A8A 35%, #8BA3C4 65%, #D8CFC0 100%)",
    color: "#fff",
  },
  rose: {
    label: "Warm",
    background: "linear-gradient(135deg, #C84040 0%, #D47060 35%, #E8A898 65%, #F8E0D8 100%)",
    color: "#fff",
  },
  sky: {
    label: "Calm",
    background: "linear-gradient(135deg, #3A8AC0 0%, #6AAED8 35%, #A8D4F0 65%, #DCF0FF 100%)",
    color: "#fff",
  },
};

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const { createBoard, uploadPhoto } = useBursdagstavler();

  const [name, setName] = useState("");
  const [alder, setAlder] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [adjustingSrc, setAdjustingSrc] = useState<string | null>(null);
  const [imageTransform, setImageTransform] = useState<ImageTransform | null>(null);

  const [bannerTheme, setBannerTheme] = useState<BannerTheme>("navy");
  const [bannerCustomFile, setBannerCustomFile] = useState<File | null>(null);
  const [bannerCustomPreview, setBannerCustomPreview] = useState<string | null>(null);

  const [date, setDate] = useState("");
  const [openingLine, setOpeningLine] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerFileInputRef = useRef<HTMLInputElement>(null);

  const handleNext = () => {
    if (step < 5) setStep(s => s + 1);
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

  const [adjustingFile, setAdjustingFile] = useState<File | null>(null);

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

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      let bildeUrl: string | null = null;
      if (imageFile) {
        bildeUrl = await uploadPhoto(imageFile);
      }

      let bannerCustomUrl: string | null = null;
      if (bannerTheme === "custom" && bannerCustomFile) {
        bannerCustomUrl = await uploadPhoto(bannerCustomFile);
      }

      const alderVal = alder.trim() !== "" ? parseInt(alder, 10) : undefined;
      const res = await createBoard.mutateAsync({
        data: {
          pasientNavn: name,
          alder: alderVal ?? null,
          bildeUrl,
          bildejustering: imageTransform ?? undefined,
          åpningslinje: openingLine || null,
          bursdagDato: date || null,
          relasjon: null,
          banner_theme: bannerTheme,
          banner_custom_url: bannerCustomUrl,
        }
      });

      setLocation(`/bekreftelse/${res.slug}`);
    } catch (error) {
      console.error("Failed to create board", error);
      setIsSubmitting(false);
    }
  };

  const variants = {
    enter: { opacity: 0, scale: 0.98, filter: "blur(4px)" },
    center: { opacity: 1, scale: 1, filter: "blur(0px)" },
    exit: { opacity: 0, scale: 1.02, filter: "blur(4px)", position: "absolute" as const }
  };

  return (
    <PageWrapper className="items-center justify-center p-6 sm:p-12 relative overflow-hidden">

      {step > 1 && (
        <div className="absolute top-8 left-0 w-full px-8 flex justify-between items-center z-20 max-w-4xl mx-auto left-1/2 -translate-x-1/2">
          <button onClick={handleBack} className="w-12 h-12 flex items-center justify-center rounded-full bg-card hover:bg-white shadow-warm-sm transition-colors duration-500 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex gap-2">
            {[2, 3, 4, 5].map(i => (
              <div
                key={i}
                className={`h-2 rounded-full transition-all duration-700 ${step >= i ? 'w-8 bg-primary' : 'w-2 bg-muted'}`}
              />
            ))}
          </div>
        </div>
      )}

      <div className="w-full max-w-lg mx-auto relative min-h-[500px] flex items-center justify-center">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="text-center space-y-10 w-full"
            >
              <div className="w-48 h-48 mx-auto rounded-full bg-white shadow-warm-lg p-4 overflow-hidden">
                <img src={getAssetUrl("images/cake.png")} alt="Birthday Cake" className="w-full h-full object-cover rounded-full" />
              </div>
              <div>
                <h1 className="text-4xl sm:text-5xl font-display text-foreground leading-tight">
                  Gjør bursdagen deres uforglemmelig.
                </h1>
              </div>
              <Button onClick={handleNext} size="lg" className="w-full sm:w-auto min-w-[280px]">
                Opprett en bursdagstavle
              </Button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="w-full space-y-8"
            >
              <h2 className="text-4xl font-display text-center leading-tight">
                Hvem skal feires?
              </h2>

              <div className="space-y-6 bg-card p-8 rounded-3xl shadow-warm-md border border-white">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground ml-2">Navnet deres</label>
                  <Input
                    autoFocus
                    placeholder="f.eks. Henrik"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="text-lg"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground ml-2">Hvor mange år fyller de?</label>
                  <Input
                    type="number"
                    placeholder="f.eks. 30"
                    min={1}
                    max={120}
                    value={alder}
                    onChange={e => setAlder(e.target.value)}
                    className="text-lg"
                  />
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <Button onClick={handleNext} disabled={name.trim().length < 2} size="lg" className="w-full sm:w-auto min-w-[200px]">
                  Neste
                </Button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="w-full space-y-10 text-center"
            >
              <h2 className="text-4xl font-display leading-tight">
                Legg til et bilde av {name}
              </h2>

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
                      className="relative w-64 h-64 rounded-full border-4 border-dashed border-muted bg-card shadow-warm-md overflow-hidden group"
                      style={{ cursor: imagePreview ? "pointer" : "default" }}
                      onClick={() => imagePreview && fileInputRef.current?.click()}
                    >
                      {imagePreview ? (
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
                      ) : (
                        <div className="w-full h-full p-4 flex items-center justify-center relative">
                          <img src={getAssetUrl("images/wreath.png")} alt="Wreath" className="w-full h-full object-contain opacity-60" />
                          <Camera className="absolute w-12 h-12 text-muted-foreground/50" />
                        </div>
                      )}

                      {imagePreview && (
                        <div className="absolute inset-0 bg-background/40 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                            Bytt bilde
                          </Button>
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

                  <div className="flex flex-col gap-4 max-w-xs mx-auto">
                    {!imagePreview && (
                      <Button variant="secondary" onClick={() => fileInputRef.current?.click()} className="w-full">
                        <Upload className="w-5 h-5 mr-2" /> Velg bilde
                      </Button>
                    )}
                    <Button onClick={handleNext} size="lg" className="w-full">
                      {imagePreview ? "Ser bra ut, neste" : "Hopp over for nå"}
                    </Button>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="w-full space-y-8 text-center"
            >
              <div className="space-y-2">
                <h2
                  className="text-4xl leading-tight"
                  style={{ fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", fontStyle: "italic" }}
                >
                  Velg bakgrunn for {name}s tavle
                </h2>
                <p style={{ fontFamily: "'Lora', serif", fontStyle: "italic", color: "#8B7B70", fontSize: "15px" }}>
                  Dette er det første alle ser når de åpner tavlen.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {(["navy", "rose", "sky"] as BannerTheme[]).map((theme) => {
                  const t = BANNER_THEMES[theme];
                  const isSelected = bannerTheme === theme;
                  return (
                    <div
                      key={theme}
                      className="flex flex-col items-center gap-2 cursor-pointer"
                      onClick={() => setBannerTheme(theme)}
                    >
                      <div
                        className="w-full rounded-xl overflow-hidden transition-all duration-200"
                        style={{
                          height: "160px",
                          background: t.background,
                          border: isSelected ? "2px solid #6B8E8A" : "2px solid transparent",
                          boxShadow: isSelected
                            ? "0 4px 16px rgba(107,142,138,0.25)"
                            : "0 2px 8px rgba(90,55,35,0.10)",
                          outline: isSelected ? "2px solid #6B8E8A" : "none",
                          outlineOffset: "2px",
                        }}
                      />
                      <span style={{ fontFamily: "'Lora', serif", fontSize: "13px", color: "#5A3723" }}>
                        {t.label}
                      </span>
                    </div>
                  );
                })}

                <div className="flex flex-col items-center gap-2 cursor-pointer" onClick={() => bannerFileInputRef.current?.click()}>
                  <div
                    className="w-full rounded-xl overflow-hidden transition-all duration-200 flex flex-col items-center justify-center gap-1.5 relative"
                    style={{
                      height: "160px",
                      border: bannerTheme === "custom" ? "2px solid #6B8E8A" : "2px dashed #8FAF8A",
                      boxShadow: bannerTheme === "custom"
                        ? "0 4px 16px rgba(107,142,138,0.25)"
                        : "0 2px 8px rgba(90,55,35,0.06)",
                      background: bannerCustomPreview ? "transparent" : "#F5F8F5",
                      outline: bannerTheme === "custom" ? "2px solid #6B8E8A" : "none",
                      outlineOffset: "2px",
                    }}
                  >
                    {bannerCustomPreview ? (
                      <img
                        src={bannerCustomPreview}
                        alt="Custom banner"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <ImagePlus className="w-6 h-6" style={{ color: "#8FAF8A" }} />
                        <span style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "12px", color: "#8B7B70" }}>
                          Last opp din egen
                        </span>
                        <span style={{ fontFamily: "'Lora', serif", fontSize: "11px", color: "#9FAF9A" }}>
                          Foto eller Canva-eksport
                        </span>
                        <a
                          href="https://canva.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "11px", color: "#7A9F7A", marginTop: "2px" }}
                        >
                          Design i Canva →
                        </a>
                      </>
                    )}
                  </div>
                  <span style={{ fontFamily: "'Lora', serif", fontSize: "13px", color: "#5A3723" }}>
                    Egendefinert
                  </span>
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
                onClick={() => { setBannerTheme("navy"); handleNext(); }}
                style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "12px", color: "#8FAF8A" }}
                className="underline underline-offset-2 opacity-70 hover:opacity-100 transition-opacity"
              >
                Hopp over — bruk Classic-bakgrunn →
              </button>

              <div className="pt-2">
                <Button
                  onClick={handleNext}
                  size="lg"
                  className="w-full sm:w-auto min-w-[240px]"
                  style={{ background: "#6B8E8A", borderColor: "#6B8E8A" }}
                >
                  Ser perfekt ut →
                </Button>
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div
              key="step5"
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="w-full space-y-8"
            >
              <h2 className="text-4xl font-display text-center leading-tight">
                De siste detaljene
              </h2>

              <div className="space-y-8 bg-card p-8 rounded-3xl shadow-warm-md border border-white">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-foreground ml-2 flex items-center gap-2">
                    <CalendarHeart className="w-4 h-4 text-primary" /> Når er bursdagen?
                  </label>
                  <Input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="text-lg"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-foreground ml-2">En fin åpningslinje</label>
                  <Textarea
                    placeholder={`f.eks. ${name} fyller år og fortjener all kjærligheten i verden.`}
                    value={openingLine}
                    onChange={e => setOpeningLine(e.target.value)}
                    className="text-lg"
                  />
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  size="lg"
                  className="w-full sm:w-auto min-w-[240px]"
                >
                  {isSubmitting ? "Klargjør tavlen..." : "Gjør tavlen klar ✨"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageWrapper>
  );
}
