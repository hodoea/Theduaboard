import { useState } from "react";
import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/page-wrapper";
import { useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { Copy, MessageCircle, ArrowRight } from "lucide-react";
import { getAssetUrl } from "@/lib/utils";
import { Link } from "wouter";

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

  const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}tavle/${slug}/bidra`;
  const viewUrl = `/tavle/${slug}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleWhatsApp = () => {
    const text = `Legg til en hilsen på ${board.pasientNavn}s bursdagstavle 🎂 ${shareUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <PageWrapper className="items-center justify-center p-6 py-20 relative overflow-hidden">
      
      {/* Decorative glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] rounded-full bg-warm-gold/10 blur-[80px] -z-10" />

      <div className="max-w-xl w-full text-center space-y-12">
        
        <div className="relative w-48 h-48 mx-auto">
          <div className="absolute inset-[-10%] rounded-full bg-warm-gold/20 blur-xl animate-pulse" style={{ animationDuration: '4s' }} />
          <div className="w-full h-full rounded-full border-4 border-white shadow-warm-lg overflow-hidden relative z-10 bg-card">
            {board.bildeUrl ? (
              <img src={board.bildeUrl} alt={board.pasientNavn} className="w-full h-full object-cover" />
            ) : (
              <img src={getAssetUrl("images/wreath.png")} alt="Placeholder" className="w-full h-full object-cover opacity-60 p-4" />
            )}
          </div>
        </div>

        <div>
          <h1 className="text-4xl sm:text-5xl font-display text-foreground leading-tight mb-4">
            {board.pasientNavn}s tavle er klar 🎂
          </h1>
          <p className="text-lg text-muted-foreground font-sans max-w-md mx-auto">
            Nå gjenstår det bare å invitere venner og familie til å legge igjen en liten hilsen.
          </p>
        </div>

        <div className="bg-card p-8 rounded-3xl shadow-warm-md border border-white space-y-4 max-w-sm mx-auto">
          <Button onClick={handleCopy} size="lg" className="w-full justify-between group">
            <span className="flex items-center">
              <Copy className="w-5 h-5 mr-3 opacity-70 group-hover:opacity-100 transition-opacity" />
              {copied ? "Lenke kopiert!" : "Kopier lenke"}
            </span>
            <span className="text-xs bg-black/10 px-2 py-1 rounded-md opacity-60 group-hover:opacity-100 transition-opacity">URL</span>
          </Button>

          <Button onClick={handleWhatsApp} variant="secondary" size="lg" className="w-full justify-start text-[#075E54] hover:text-[#075E54] hover:bg-[#25D366]/10 border-transparent">
            <MessageCircle className="w-5 h-5 mr-3 text-[#25D366]" />
            Del på WhatsApp
          </Button>
        </div>

        <div className="pt-8">
          <Link href={viewUrl} className="inline-flex items-center text-muted-foreground hover:text-foreground font-medium transition-colors duration-500 group">
            Gå til tavlen <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform duration-500" />
          </Link>
        </div>

      </div>
    </PageWrapper>
  );
}
