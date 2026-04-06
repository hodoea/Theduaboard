import { useState } from "react";
import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/page-wrapper";
import { useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey, useUpdateSplash } from "@workspace/api-client-react";
import { Copy, MessageCircle, Gift } from "lucide-react";
import { getAssetUrl } from "@/lib/utils";
import { Link } from "wouter";
import { motion } from "framer-motion";

const BASE = import.meta.env.BASE_URL;
const lora = { fontFamily: "'Lora', serif" };
const heading = { fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", fontStyle: "italic" };
const loraDempt = { fontFamily: "'Lora', serif", fontStyle: "italic", color: "#8B7B70" };
const TEAL = "#6B8E8A";
const AMBER = "#D4A853";

export default function Confirmation() {
  const [, params] = useRoute("/bekreftelse/:slug");
  const slug = params?.slug;
  const [copied, setCopied] = useState(false);
  const [copiedSpecial, setCopiedSpecial] = useState(false);
  const [copiedSplashLink, setCopiedSplashLink] = useState(false);
  const [splashMsg, setSplashMsg] = useState("");
  const [splashSaved, setSplashSaved] = useState(false);

  const { data: board, isLoading } = useGetTavle(slug || "", {
    query: { enabled: !!slug, queryKey: getGetTavleQueryKey(slug || "") }
  });

  const updateSplashMutation = useUpdateSplash();

  if (isLoading || !board) {
    return (
      <PageWrapper className="items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </PageWrapper>
    );
  }

  const origin = window.location.origin;
  const basePath = import.meta.env.BASE_URL;
  const boardPath = `${basePath}tavle/${slug}`;
  const shareUrl = `${origin}${boardPath}`;
  const specialUrl = `${shareUrl}?for=them`;
  const contributeUrl = `/${boardPath.replace(/^\//, "")}`;

  const currentSplashMsg = splashMsg !== "" ? splashMsg : (board.splash_message ?? "Happy Birthday 🎂");

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 4000);
  };

  const handleCopySpecial = () => {
    navigator.clipboard.writeText(specialUrl);
    setCopiedSpecial(true);
    setTimeout(() => setCopiedSpecial(false), 4000);
  };

  const handleCopySplashLink = () => {
    navigator.clipboard.writeText(specialUrl);
    setCopiedSplashLink(true);
    setTimeout(() => setCopiedSplashLink(false), 4000);
  };

  const handleWhatsApp = () => {
    const text = `I created a Careboard for ${board.pasientNavn} who is going through something difficult right now. Add your love — a message, a prayer, a photo from a time you shared together. It takes two minutes and no account is needed. They will open it when they are ready: ${shareUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleWhatsAppSpecial = () => {
    const text = `This is for you 🎂 ${specialUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleSaveSplashMsg = () => {
    if (!slug) return;
    const msg = splashMsg.slice(0, 60) || "Happy Birthday 🎂";
    updateSplashMutation.mutate(
      { slug, data: { splash_message: msg } },
      {
        onSuccess: () => {
          setSplashSaved(true);
          setTimeout(() => setSplashSaved(false), 3000);
        },
      }
    );
  };

  return (
    <PageWrapper className="items-center justify-center p-6 py-20 relative overflow-hidden">

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] rounded-full bg-warm-gold/10 blur-[80px] -z-10" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-xl w-full space-y-10"
      >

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

        {/* ── Warm divider ── */}
        <div className="flex items-center gap-4 max-w-sm mx-auto">
          <div className="flex-1 h-px" style={{ background: "linear-gradient(to right, transparent, #D4A853, transparent)" }} />
        </div>

        {/* ── Send directly to [Name] ── */}
        <div className="max-w-sm mx-auto">
          <p className="text-center mb-4" style={{ ...loraDempt, fontSize: "14px" }}>
            Send directly to {board.pasientNavn} 🎂
          </p>
          <div
            className="rounded-2xl p-5 space-y-3"
            style={{
              background: "#FDF8EE",
              borderLeft: `4px solid ${AMBER}`,
              boxShadow: "0 2px 16px rgba(212,168,83,0.12)",
            }}
          >
            <div className="flex items-start gap-3">
              <Gift className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: AMBER }} />
              <p style={{ ...loraDempt, fontSize: "13px", lineHeight: "1.5" }}>
                This special link shows {board.pasientNavn} a beautiful surprise before they see the board. Share it only with them.
              </p>
            </div>
            <Button
              onClick={handleCopySpecial}
              size="sm"
              className="w-full justify-start gap-2"
              style={{ background: AMBER, borderColor: AMBER, color: "white" }}
            >
              <Copy className="w-4 h-4 opacity-80" />
              {copiedSpecial ? "Copied ✓" : `Copy link for ${board.pasientNavn}`}
            </Button>
            <Button
              onClick={handleWhatsAppSpecial}
              variant="secondary"
              size="sm"
              className="w-full justify-start gap-2 text-[#075E54] hover:text-[#075E54] hover:bg-[#25D366]/10 border-transparent"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              {`Send to ${board.pasientNavn} on WhatsApp`}
            </Button>
          </div>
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

        {/* ── Warm divider ── */}
        <div className="flex items-center gap-4 max-w-sm mx-auto pt-4">
          <div className="flex-1 h-px" style={{ background: "linear-gradient(to right, transparent, #C4896A40, transparent)" }} />
        </div>

        {/* ── Intro splash editor ── */}
        <div className="max-w-sm mx-auto space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-2xl" style={{ ...heading, color: "#5A3A2C" }}>
              Intro splash for {board.pasientNavn} 🎂
            </h2>
            <p style={{ ...loraDempt, fontSize: "13px" }}>
              Customise what {board.pasientNavn} sees when they first open their board.
            </p>
          </div>

          {/* Field 1: Message */}
          <div className="space-y-2">
            <label style={{ ...lora, fontSize: "13px", color: "#8B7B70", display: "block" }}>
              Message on the envelope
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={60}
                value={splashMsg !== "" ? splashMsg : (board.splash_message ?? "Happy Birthday 🎂")}
                onChange={e => setSplashMsg(e.target.value)}
                placeholder="Happy Birthday 🎂"
                className="flex-1 px-3 py-2 rounded-xl border border-muted bg-white text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-warm-gold/40"
                style={{ fontFamily: "'Lora', serif" }}
              />
              <Button
                size="sm"
                onClick={handleSaveSplashMsg}
                disabled={updateSplashMutation.isPending}
                style={{ background: TEAL, borderColor: TEAL, color: "white", whiteSpace: "nowrap" }}
              >
                {splashSaved ? "Saved ✓" : "Save"}
              </Button>
            </div>
            <p style={{ ...loraDempt, fontSize: "11px" }}>
              {(splashMsg !== "" ? splashMsg : (board.splash_message ?? "Happy Birthday 🎂")).length}/60 characters
            </p>
          </div>

          {/* Field 2: Preview */}
          <div className="space-y-2">
            <p style={{ ...lora, fontSize: "13px", color: "#8B7B70" }}>Preview</p>
            <div
              className="rounded-2xl overflow-hidden"
              style={{
                background: "#F5EFE6",
                padding: "16px",
                display: "flex",
                justifyContent: "center",
              }}
            >
              <div style={{ position: "relative", width: "200px" }}>
                <img
                  src={`${BASE}images/envelope-open.png`}
                  alt="Envelope open"
                  style={{ width: "100%", height: "auto", mixBlendMode: "multiply" }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "55%",
                    transform: "translateX(-50%)",
                    textAlign: "center",
                    width: "65%",
                    pointerEvents: "none",
                  }}
                >
                  <div style={{ fontFamily: "'Caveat', cursive", fontSize: "16px", color: "#3D3530", lineHeight: 1.2 }}>
                    {board.pasientNavn}
                  </div>
                  <div style={{ fontFamily: "'Caveat', cursive", fontSize: "12px", color: "#6B5B53", lineHeight: 1.2, marginTop: "2px" }}>
                    {currentSplashMsg}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Field 3: Special link */}
          <div className="space-y-2">
            <p style={{ ...loraDempt, fontSize: "13px" }}>
              Share this link only with {board.pasientNavn}
            </p>
            <div className="flex gap-2 items-center">
              <div
                className="flex-1 px-3 py-2 rounded-xl border border-muted bg-white/60 text-sm truncate"
                style={{ fontFamily: "monospace", fontSize: "11px", color: "#6B5B53" }}
              >
                {specialUrl}
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleCopySplashLink}
                style={{ whiteSpace: "nowrap", flexShrink: 0 }}
              >
                <Copy className="w-3.5 h-3.5 mr-1" />
                {copiedSplashLink ? "✓" : "Copy"}
              </Button>
            </div>
          </div>
        </div>

      </motion.div>
    </PageWrapper>
  );
}
