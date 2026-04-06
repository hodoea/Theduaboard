import { useState, useRef } from "react";
import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/page-wrapper";
import { useGetTavle, useBursdagstavler } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { Copy, MessageCircle, ImagePlus } from "lucide-react";
import { getAssetUrl } from "@/lib/utils";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";

const lora = { fontFamily: "'Lora', serif" };
const heading = { fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", fontStyle: "italic" };
const loraDempt = { fontFamily: "'Lora', serif", fontStyle: "italic", color: "#8B7B70" };
const TEAL = "#6B8E8A";

type BannerTheme = "cream" | "pink" | "green" | "custom";

const BANNER_OPTIONS: { theme: BannerTheme; label: string; image?: string }[] = [
  { theme: "cream", label: "Cream",  image: "images/banner-cream.png" },
  { theme: "pink",  label: "Pink",   image: "images/banner-pink.png"  },
  { theme: "green", label: "Yellow", image: "images/banner-green.png" },
  { theme: "custom", label: "Custom" },
];

function getBannerPreviewStyle(theme: string, customPreview?: string | null, customUrl?: string | null): React.CSSProperties {
  if (theme === "custom") {
    const url = customPreview || customUrl;
    if (url) return { backgroundImage: `url(${url})`, backgroundSize: "cover", backgroundPosition: "center" };
    return { background: "#F5F8F5" };
  }
  const imageMap: Record<string, string> = {
    cream: getAssetUrl("images/banner-cream.png"),
    pink:  getAssetUrl("images/banner-pink.png"),
    green: getAssetUrl("images/banner-green.png"),
    navy:  "",
    rose:  "",
    sky:   "",
  };
  const gradientMap: Record<string, string> = {
    navy: "linear-gradient(135deg, #1B2E5E 0%, #2C4A8A 35%, #8BA3C4 65%, #D8CFC0 100%)",
    rose: "linear-gradient(135deg, #C84040 0%, #D47060 35%, #E8A898 65%, #F8E0D8 100%)",
    sky:  "linear-gradient(135deg, #3A8AC0 0%, #6AAED8 35%, #A8D4F0 65%, #DCF0FF 100%)",
  };
  if (imageMap[theme]) {
    return { backgroundImage: `url(${imageMap[theme]})`, backgroundSize: "cover", backgroundPosition: "center" };
  }
  return { background: gradientMap[theme] ?? gradientMap["navy"] };
}

export default function Confirmation() {
  const [, params] = useRoute("/bekreftelse/:slug");
  const slug = params?.slug;
  const [copied, setCopied] = useState(false);

  const { data: board, isLoading } = useGetTavle(slug || "", {
    query: { enabled: !!slug, queryKey: getGetTavleQueryKey(slug || "") }
  });

  // Banner picker state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<BannerTheme | null>(null);
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [customPreview, setCustomPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const customFileRef = useRef<HTMLInputElement>(null);

  const { updateBanner, uploadPhoto } = useBursdagstavler();

  if (isLoading || !board) {
    return (
      <PageWrapper className="items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </PageWrapper>
    );
  }

  const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}tavle/${slug}`;
  const contributeUrl = `/tavle/${slug}`;

  const activeBannerTheme = selectedTheme ?? (board.banner_theme as BannerTheme) ?? "cream";
  const currentPreviewStyle = getBannerPreviewStyle(
    activeBannerTheme,
    selectedTheme === "custom" ? customPreview : null,
    board.banner_custom_url
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 4000);
  };

  const handleWhatsApp = () => {
    const text = `I created a Careboard for ${board.pasientNavn} who is going through something difficult right now. Add your love — a message, a prayer, a photo from a time you shared together. It takes two minutes and no account is needed. They will open it when they are ready: ${shareUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleCustomFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 10 * 1024 * 1024) return;
    setCustomFile(file);
    setCustomPreview(URL.createObjectURL(file));
    setSelectedTheme("custom");
    e.target.value = "";
  };

  const handleSave = async () => {
    if (!selectedTheme) return;
    setIsSaving(true);
    try {
      let customUrl: string | null | undefined = undefined;
      if (selectedTheme === "custom" && customFile) {
        customUrl = await uploadPhoto(customFile);
      } else if (selectedTheme !== "custom") {
        customUrl = null;
      }
      await updateBanner.mutateAsync({
        slug: slug!,
        banner_theme: selectedTheme,
        banner_custom_url: customUrl,
      });
      setSelectedTheme(null);
      setCustomFile(null);
      setCustomPreview(null);
      setPickerOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const isDirty = selectedTheme !== null;
  const savedBannerTheme = (board.banner_theme as BannerTheme) ?? "cream";

  return (
    <PageWrapper className="items-center justify-center p-6 py-20 relative overflow-hidden">

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] rounded-full bg-warm-gold/10 blur-[80px] -z-10" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-xl w-full space-y-10"
      >

        {/* ── Banner preview + picker ── */}
        <div className="space-y-3">
          {/* Current banner preview */}
          <div
            className="w-full rounded-2xl overflow-hidden"
            style={{ height: "100px", ...currentPreviewStyle }}
          />

          {/* Change background button */}
          <div className="flex justify-center">
            <button
              onClick={() => setPickerOpen(v => !v)}
              style={{
                ...lora,
                fontSize: "13px",
                color: TEAL,
                border: `1.5px solid ${TEAL}`,
                borderRadius: "999px",
                padding: "6px 20px",
                background: "transparent",
                cursor: "pointer",
                transition: "background 0.2s",
              }}
            >
              Change background
            </button>
          </div>

          {/* Picker cards */}
          <AnimatePresence>
            {pickerOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                style={{ overflow: "hidden" }}
              >
                <div className="space-y-3 pt-2">
                  {BANNER_OPTIONS.map(opt => {
                    const isActive = selectedTheme
                      ? selectedTheme === opt.theme
                      : savedBannerTheme === opt.theme;

                    const cardStyle: React.CSSProperties = {
                      width: "100%",
                      height: "80px",
                      borderRadius: "12px",
                      overflow: "hidden",
                      cursor: "pointer",
                      border: isActive ? `2px solid ${TEAL}` : "2px solid transparent",
                      boxShadow: isActive
                        ? `0 4px 16px rgba(107,142,138,0.25)`
                        : "0 2px 8px rgba(90,55,35,0.10)",
                      position: "relative",
                      flexShrink: 0,
                      ...(opt.theme !== "custom"
                        ? getBannerPreviewStyle(opt.theme)
                        : opt.theme === "custom" && customPreview
                        ? { backgroundImage: `url(${customPreview})`, backgroundSize: "cover", backgroundPosition: "center" }
                        : { background: "#F5F8F5", border: isActive ? `2px solid ${TEAL}` : `2px dashed #8FAF8A` }
                      ),
                    };

                    return (
                      <div key={opt.theme} className="space-y-1.5">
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
                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                              <ImagePlus className="w-5 h-5" style={{ color: "#8FAF8A" }} />
                              <span style={{ ...loraDempt, fontSize: "12px" }}>Upload your own</span>
                            </div>
                          )}
                        </div>
                        <p style={{ ...lora, fontSize: "12px", color: "#5A3723", textAlign: "center" }}>{opt.label}</p>
                      </div>
                    );
                  })}

                  <input
                    type="file"
                    ref={customFileRef}
                    onChange={handleCustomFile}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                  />

                  {/* Save button — only shown when something is selected */}
                  <AnimatePresence>
                    {isDirty && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Button
                          onClick={handleSave}
                          disabled={isSaving || (selectedTheme === "custom" && !customFile)}
                          size="sm"
                          className="w-full"
                          style={{ background: TEAL, borderColor: TEAL }}
                        >
                          {isSaving ? "Saving..." : "Save background"}
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Profile photo ── */}
        <div className="relative w-40 h-40 mx-auto">
          <div className="absolute inset-[-10%] rounded-full bg-warm-gold/20 blur-xl animate-pulse" style={{ animationDuration: "4s" }} />
          <div className="w-full h-full rounded-full border-4 border-white shadow-warm-lg overflow-hidden relative z-10 bg-card">
            {board.bildeUrl ? (
              <img src={board.bildeUrl} alt={board.pasientNavn} className="w-full h-full object-cover" />
            ) : (
              <img src={getAssetUrl("images/wreath.png")} alt="Wreath" className="w-full h-full object-cover opacity-60 p-4" />
            )}
          </div>
        </div>

        {/* ── Heading ── */}
        <div className="space-y-3 text-center">
          <h1 className="text-4xl sm:text-5xl leading-tight text-foreground" style={heading}>
            {board.pasientNavn}'s board is ready. 🌿
          </h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto leading-relaxed" style={lora}>
            Now invite everyone who loves them. The more people who show up — the more they will feel it.
          </p>
        </div>

        {/* ── Share actions ── */}
        <div className="bg-card p-8 rounded-3xl shadow-warm-md border border-white space-y-4 max-w-sm mx-auto">
          <Button
            onClick={handleCopy}
            size="lg"
            className="w-full justify-start gap-3"
            style={{ background: TEAL, borderColor: TEAL }}
          >
            <Copy className="w-5 h-5 opacity-80" />
            {copied ? "Link copied. Now share it. 🌿" : "Copy link"}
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
        </div>

        {/* ── Add own message ── */}
        <Link
          href={contributeUrl}
          className="block text-center transition-colors duration-300"
          style={{ ...loraDempt, fontSize: "14px", color: "#8B7B70" }}
        >
          Want to add your own message first? →
        </Link>

        {/* ── Privacy note ── */}
        <p className="text-center" style={{ ...loraDempt, fontSize: "13px", color: "#9FAF9A" }}>
          The board is private. Only people with the link can see it. 🌿
        </p>

      </motion.div>
    </PageWrapper>
  );
}
