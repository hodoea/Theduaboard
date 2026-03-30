import { useState, useRef } from "react";
import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageWrapper } from "@/components/page-wrapper";
import { useBursdagstavler, useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { Camera, Image as ImageIcon, Sparkles, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

type TileType = "hilsen" | "minne" | "skål";

export default function Contribute() {
  const [, params] = useRoute("/tavle/:slug/bidra");
  const slug = params?.slug;

  const { data: board, isLoading: boardLoading } = useGetTavle(slug || "", {
    query: { enabled: !!slug, queryKey: getGetTavleQueryKey(slug || "") }
  });

  const { addTile, uploadPhoto, getAIStarter } = useBursdagstavler();

  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<TileType>("hilsen");
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isGettingAI, setIsGettingAI] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleAIHelper = async () => {
    if (!board) return;
    setIsGettingAI(true);
    try {
      const res = await getAIStarter.mutateAsync({
        data: { tileType: type, pasientNavn: board.pasientNavn }
      });
      setMessage(prev => {
        const text = prev.trim();
        return text ? `${text} ${res.starter} ` : `${res.starter} `;
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsGettingAI(false);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setIsSubmitting(true);
    try {
      let bildeUrl = null;
      if (type === "minne" && imageFile) {
        try {
          const uploadRes = await uploadPhoto.mutateAsync({ data: { file: imageFile } });
          bildeUrl = uploadRes.url;
        } catch {
          // Continue without image if upload fails
        }
      }

      await addTile.mutateAsync({
        slug: slug!,
        data: {
          bidragsyterNavn: name,
          melding: message,
          tileType: type,
          bildeUrl,
          bildetekst: caption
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
    setCaption("");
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
            <Button onClick={() => window.location.href = `${import.meta.env.BASE_URL}tavle/${slug}`} variant="ghost" className="w-full">
              Gå til tavlen
            </Button>
          </div>
        </motion.div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper className="py-12 px-4 sm:px-6 max-w-2xl mx-auto w-full bg-background">
      
      <div className="text-center mb-10 space-y-3">
        <h1 className="text-4xl font-display text-foreground">
          Skriv en hilsen til {board.pasientNavn}
        </h1>
        <p className="text-muted-foreground font-sans text-lg">
          Velg formatet som passer deg best.
        </p>
      </div>

      <div className="space-y-8">
        
        {/* Name Input */}
        <div className="space-y-3">
          <label className="text-sm font-medium ml-2">Ditt navn</label>
          <Input 
            placeholder="f.eks. Bestemor" 
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>

        {/* Type Selection */}
        <div className="space-y-3">
          <label className="text-sm font-medium ml-2">Hva vil du legge til?</label>
          <div className="grid grid-cols-3 gap-3">
            <TypeCard 
              active={type === "hilsen"} 
              onClick={() => setType("hilsen")}
              icon="🎂"
              label="Hilsen"
              colorClass="bg-warm-gold/20 border-warm-gold/40 text-foreground"
            />
            <TypeCard 
              active={type === "minne"} 
              onClick={() => setType("minne")}
              icon="📷"
              label="Minne"
              colorClass="bg-card border-muted-foreground/20 text-foreground"
            />
            <TypeCard 
              active={type === "skål"} 
              onClick={() => setType("skål")}
              icon="🥂"
              label="Skål"
              colorClass="bg-warm-champagne/40 border-warm-champagne text-foreground"
            />
          </div>
        </div>

        {/* Memory specific fields */}
        <AnimatePresence>
          {type === "minne" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
              className="space-y-6 overflow-hidden"
            >
              <div className="bg-card rounded-3xl p-6 border shadow-warm-sm">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-video rounded-2xl border-2 border-dashed border-muted flex flex-col items-center justify-center cursor-pointer hover:bg-muted/30 transition-colors overflow-hidden relative group"
                >
                  {imagePreview ? (
                    <>
                      <img src={imagePreview} alt="Upload preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-white font-medium flex items-center"><Camera className="mr-2 w-5 h-5"/> Bytt bilde</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-muted-foreground flex flex-col items-center gap-3">
                      <ImageIcon className="w-10 h-10 opacity-50" />
                      <span className="font-medium">Klikk for å laste opp bilde</span>
                    </div>
                  )}
                </div>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                
                <div className="mt-4 space-y-2">
                  <label className="text-xs font-medium ml-2 text-muted-foreground uppercase tracking-wider">Bildetekst</label>
                  <Input 
                    placeholder="Jeg var der med deg da, og jeg er her med deg nå."
                    value={caption}
                    onChange={e => setCaption(e.target.value)}
                    className="italic font-sans h-12"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Message Input */}
        <div className="space-y-3">
          <label className="text-sm font-medium ml-2">Din melding</label>
          <div className="relative">
            <Textarea 
              placeholder={type === 'skål' ? "Skål for de neste 30 årene!" : "Din hilsen..."}
              value={message}
              onChange={e => setMessage(e.target.value)}
              className="min-h-[160px] pb-12"
            />
            <button 
              onClick={handleAIHelper}
              disabled={isGettingAI}
              className="absolute bottom-3 right-4 text-xs font-medium text-warm-gold hover:text-primary transition-colors flex items-center gap-1.5 bg-warm-gold/10 px-3 py-1.5 rounded-full"
            >
              {isGettingAI ? "Tenker..." : (
                <>Trenger du hjelp med ordene? <Sparkles className="w-3 h-3" /></>
              )}
            </button>
          </div>
        </div>

        {/* Submit */}
        <div className="pt-6">
          <Button 
            onClick={handleSubmit} 
            disabled={!name.trim() || isSubmitting} 
            size="lg" 
            className="w-full text-lg h-14 shadow-warm-lg"
          >
            {isSubmitting ? "Sender kjærlighet..." : "Legg til hilsen"}
          </Button>
        </div>

      </div>
    </PageWrapper>
  );
}

function TypeCard({ active, onClick, icon, label, colorClass }: { active: boolean, onClick: () => void, icon: string, label: string, colorClass: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center py-6 px-2 rounded-2xl border-2 transition-all duration-500 relative overflow-hidden",
        active ? colorClass : "bg-card border-transparent hover:border-muted text-muted-foreground",
        active && "shadow-warm-md scale-[1.02]"
      )}
    >
      <span className="text-3xl mb-2 block">{icon}</span>
      <span className={cn("font-medium text-sm", active ? "font-semibold" : "")}>{label}</span>
      {active && (
        <motion.div layoutId="activeTypeOutline" className="absolute inset-0 border-2 border-current rounded-2xl opacity-20 pointer-events-none" />
      )}
    </button>
  );
}
