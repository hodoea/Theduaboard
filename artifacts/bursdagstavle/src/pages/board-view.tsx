import { useState, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";
import { PageWrapper } from "@/components/page-wrapper";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { cn, getAssetUrl } from "@/lib/utils";
import { Illustrasjon } from "@/lib/illustrations";
import { Plus, Maximize2, LayoutGrid, Play } from "lucide-react";
import type { Tile } from "@workspace/api-client-react";

export default function BoardView() {
  const [, params] = useRoute("/tavle/:slug");
  const slug = params?.slug;

  const { data: board, isLoading } = useGetTavle(slug || "", {
    query: { enabled: !!slug, refetchInterval: 10000, queryKey: getGetTavleQueryKey(slug || "") }
  });

  const [mode, setMode] = useState<"scroll" | "slideshow">("scroll");

  if (isLoading || !board) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative selection:bg-primary/20">
      
      <AnimatePresence mode="wait">
        {mode === "scroll" ? (
          <motion.div 
            key="scroll"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="pb-32"
          >
            <BoardHeader board={board} />
            <div className="max-w-6xl mx-auto px-4 sm:px-8 mt-12">
              {board.tiles && board.tiles.length > 0 ? (
                <div className="masonry-grid">
                  {board.tiles.map((tile, i) => (
                    <motion.div
                      key={tile.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.8, delay: i * 0.1, ease: "easeOut" }}
                      className="masonry-item"
                    >
                      <TileComponent tile={tile} />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <EmptyState slug={slug!} name={board.pasientNavn} />
              )}
            </div>
            
            {/* Sticky Actions Bar */}
            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white/80 backdrop-blur-md p-2 rounded-full shadow-warm-lg border border-white/50 z-50">
              <Button onClick={() => setMode("slideshow")} variant="ghost" size="sm" className="rounded-full px-5 text-muted-foreground hover:text-foreground">
                <Play className="w-4 h-4 mr-2" /> Slideshow
              </Button>
              <div className="w-px h-6 bg-muted-foreground/20" />
              <Link href={`/tavle/${slug}/bidra`}>
                <Button size="sm" className="rounded-full px-5 shadow-warm-md hover:-translate-y-0">
                  <Plus className="w-4 h-4 mr-2" /> Legg til hilsen
                </Button>
              </Link>
            </div>
          </motion.div>
        ) : (
          <SlideshowMode 
            key="slideshow" 
            board={board} 
            onClose={() => setMode("scroll")} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function BoardHeader({ board }: { board: any }) {
  return (
    <div className="pt-20 pb-10 text-center px-4 relative">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 opacity-50 pointer-events-none">
        <div className="absolute top-[-50%] left-[20%] w-[60%] h-[150%] rounded-full bg-warm-champagne/40 blur-[120px]" />
      </div>

      <div className="w-32 h-32 mx-auto rounded-full border-4 border-white shadow-warm-lg overflow-hidden mb-8 relative z-10 bg-card">
        {board.bildeUrl ? (
          <img src={board.bildeUrl} alt={board.pasientNavn} className="w-full h-full object-cover" />
        ) : (
          <img src={getAssetUrl("images/wreath.png")} alt="Wreath" className="w-full h-full object-cover opacity-80 p-2" />
        )}
      </div>
      <h1 className="text-5xl sm:text-6xl font-display text-foreground mb-4">{board.pasientNavn}</h1>
      {board.åpningslinje && (
        <p className="font-sans italic text-xl text-muted-foreground max-w-lg mx-auto leading-relaxed">
          "{board.åpningslinje}"
        </p>
      )}
    </div>
  );
}

function EmptyState({ slug, name }: { slug: string, name: string }) {
  return (
    <div className="text-center py-20 bg-card rounded-3xl border border-white border-dashed shadow-warm-sm">
      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-6 opacity-50">
        <LayoutGrid className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-2xl font-display mb-2">Tavlen er helt fersk</h3>
      <p className="text-muted-foreground mb-8">Vær den første til å skrive en hilsen til {name}.</p>
      <Link href={`/tavle/${slug}/bidra`}>
        <Button>Skriv den første hilsenen</Button>
      </Link>
    </div>
  );
}

function TileComponent({ tile }: { tile: Tile }) {
  const getStyle = () => {
    switch(tile.tileType) {
      case "minne": return "bg-card border-white";
      case "skål": return "bg-warm-champagne/30 border-warm-champagne/50";
      case "hilsen": 
      default: return "bg-[#FEFBF7] border-white"; // extra light cream
    }
  };

  return (
    <div
      className={cn("shadow-warm-sm hover:shadow-warm-md transition-shadow duration-700", getStyle())}
      style={{
        background: "white",
        padding: "16px 16px 64px 16px",
        borderRadius: "2px",
        boxShadow: "3px 6px 20px rgba(90,55,35,0.15), 0 2px 6px rgba(90,55,35,0.08)",
      }}
    >
      {/* Polaroid image area */}
      <div className="w-full overflow-hidden mb-0" style={{ aspectRatio: "1 / 1", background: "#F5EDE4" }}>
        {tile.bildeUrl ? (
          <img src={tile.bildeUrl} alt="Minne" className="w-full h-full object-cover" />
        ) : (
          <Illustrasjon
            navn={(tile as any).tileIllustrasjon}
            className="w-full h-full"
          />
        )}
      </div>

      {/* Polaroid text strip */}
      <div className="flex flex-col items-center justify-center pt-3 pb-1">
        {tile.melding && (
          <p
            className="text-center leading-snug"
            style={{
              fontFamily: "'Caveat', cursive",
              fontSize: "17px",
              color: "#3D3530",
            }}
          >
            {tile.melding}
          </p>
        )}
        <p
          className="mt-2 text-center"
          style={{
            fontFamily: "'Lora', serif",
            fontStyle: "italic",
            fontSize: "12px",
            color: "#8B6B5E",
            opacity: 0.7,
          }}
        >
          — {tile.bidragsyterNavn}
        </p>
      </div>
    </div>
  );
}

function SlideshowMode({ board, onClose }: { board: any, onClose: () => void }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const tiles = board.tiles || [];
  const totalSlides = tiles.length + 1; // +1 for the final outro slide

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev >= totalSlides - 1) {
          clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 4000); // 4 seconds per tile
    
    return () => clearInterval(timer);
  }, [totalSlides]);

  const progress = ((currentIndex + 1) / totalSlides) * 100;
  const isOutro = currentIndex === totalSlides - 1;
  const currentTile = !isOutro ? tiles[currentIndex] : null;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2, ease: "easeInOut" }}
      className="fixed inset-0 z-50 bg-background flex items-center justify-center overflow-hidden"
    >
      {/* Progress Bar */}
      <div className="absolute top-0 left-0 w-full h-1.5 bg-muted z-50">
        <motion.div 
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: "linear" }}
        />
      </div>

      <Button 
        onClick={onClose} 
        variant="ghost" 
        size="icon" 
        className="absolute top-6 right-6 z-50 bg-white/50 backdrop-blur-md rounded-full hover:bg-white"
      >
        <Maximize2 className="w-5 h-5 shrink-0" />
      </Button>

      <AnimatePresence mode="wait">
        {isOutro ? (
          <motion.div
            key="outro"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className="text-center px-8 max-w-4xl"
          >
            <h2 className="text-5xl sm:text-7xl font-display italic leading-tight text-foreground">
              {board.pasientNavn}. <br/>
              Gratulerer med dagen. <br/>
              <span className="text-primary not-italic mt-6 block text-4xl sm:text-6xl">Denne er til deg.</span>
            </h2>
            <div className="mt-16">
               <Button onClick={onClose} size="lg" variant="outline" className="rounded-full bg-transparent">
                 Lukk slideshow
               </Button>
            </div>
          </motion.div>
        ) : currentTile ? (
          <motion.div
            key={currentTile.id}
            initial={{ opacity: 0, filter: "blur(10px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(10px)", position: "absolute" }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
            className="w-full max-w-3xl px-6"
          >
            <div
              className="mx-auto shadow-warm-xl"
              style={{
                background: "white",
                padding: "20px 20px 80px 20px",
                borderRadius: "2px",
                maxWidth: "380px",
                boxShadow: "6px 12px 40px rgba(90,55,35,0.2)",
              }}
            >
              {/* Slideshow polaroid image */}
              <div className="w-full overflow-hidden" style={{ aspectRatio: "1 / 1", background: "#F5EDE4" }}>
                {currentTile.bildeUrl ? (
                  <img src={currentTile.bildeUrl} alt="Minne" className="w-full h-full object-cover" />
                ) : (
                  <Illustrasjon
                    navn={(currentTile as any).tileIllustrasjon}
                    className="w-full h-full"
                  />
                )}
              </div>

              {/* Slideshow text strip */}
              <div className="flex flex-col items-center justify-center pt-4">
                {currentTile.melding && (
                  <p
                    className="text-center leading-snug"
                    style={{ fontFamily: "'Caveat', cursive", fontSize: "22px", color: "#3D3530" }}
                  >
                    {currentTile.melding}
                  </p>
                )}
                <p
                  className="mt-3 text-center"
                  style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "14px", color: "#8B6B5E", opacity: 0.75 }}
                >
                  — {currentTile.bidragsyterNavn}
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          <div key="empty" className="text-muted-foreground">Ingen hilsener enda...</div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
