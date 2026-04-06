import { useState } from "react";
import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/page-wrapper";
import { useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { Copy, MessageCircle } from "lucide-react";
import { getAssetUrl } from "@/lib/utils";
import { Link } from "wouter";
import { motion } from "framer-motion";

const lora = { fontFamily: "'Lora', serif" };
const heading = { fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", fontStyle: "italic" };
const loraDempt = { fontFamily: "'Lora', serif", fontStyle: "italic", color: "#8B7B70" };
const TEAL = "#6B8E8A";

export default function Confirmation() {
  const [, params] = useRoute("/bekreftelse/:slug");
  const slug = params?.slug;
  const [copied, setCopied] = useState(false);

  const { data: board, isLoading } = useGetTavle(slug || "", {
    query: { enabled: !!slug, queryKey: getGetTavleQueryKey(slug || "") }
  });

  if (isLoading || !board) {
    return (
      <PageWrapper className="items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </PageWrapper>
    );
  }

  const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}tavle/${slug}`;
  const contributeUrl = `/tavle/${slug}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 4000);
  };

  const handleWhatsApp = () => {
    const text = `I created a Careboard for ${board.pasientNavn} who is going through something difficult right now. Add your love — a message, a prayer, a photo from a time you shared together. It takes two minutes and no account is needed. They will open it when they are ready: ${shareUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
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
