import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageWrapper } from "@/components/page-wrapper";
import { useBursdagstavler } from "@/hooks/use-bursdag";
import { getAssetUrl } from "@/lib/utils";
import { ChevronLeft, Camera, Upload, CalendarHeart } from "lucide-react";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const { createBoard, uploadPhoto } = useBursdagstavler();
  
  // Form State
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [openingLine, setOpeningLine] = useState("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleNext = () => {
    if (step < 4) setStep(s => s + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(s => s - 1);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      const url = URL.createObjectURL(file);
      setImagePreview(url);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      let bildeUrl = null;
      if (imageFile) {
        try {
          const uploadRes = await uploadPhoto.mutateAsync({ data: { file: imageFile } });
          bildeUrl = uploadRes.url;
        } catch {
          // Continue without image if upload fails
        }
      }

      const res = await createBoard.mutateAsync({
        data: {
          pasientNavn: name,
          bildeUrl,
          åpningslinje: openingLine || null,
          bursdagDato: date || null,
          relasjon: relation || null,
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
      
      {/* Progress indicator */}
      {step > 1 && (
        <div className="absolute top-8 left-0 w-full px-8 flex justify-between items-center z-20 max-w-4xl mx-auto left-1/2 -translate-x-1/2">
          <button onClick={handleBack} className="w-12 h-12 flex items-center justify-center rounded-full bg-card hover:bg-white shadow-warm-sm transition-colors duration-500 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex gap-2">
            {[2, 3, 4].map(i => (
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
                Hvem feirer <span className="italic text-primary">{name || "vi"}</span>?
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
                
                <div className={`space-y-2 transition-all duration-700 ease-in-out overflow-hidden ${name.length > 1 ? 'opacity-100 max-h-32' : 'opacity-0 max-h-0'}`}>
                  <label className="text-sm font-medium text-foreground ml-2">Hvordan kjenner du dem? <span className="text-muted-foreground font-normal">(valgfritt)</span></label>
                  <Input 
                    placeholder="f.eks. Kjæreste, venn, datter..." 
                    value={relation} 
                    onChange={e => setRelation(e.target.value)}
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

              <div className="flex justify-center">
                <div className="relative w-64 h-64 rounded-full border-4 border-dashed border-muted bg-card shadow-warm-md flex items-center justify-center overflow-hidden group">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="w-full h-full p-4 flex items-center justify-center relative">
                      <img src={getAssetUrl("images/wreath.png")} alt="Wreath" className="w-full h-full object-contain opacity-60" />
                      <Camera className="absolute w-12 h-12 text-muted-foreground/50" />
                    </div>
                  )}
                  
                  <div className={`absolute inset-0 bg-background/40 backdrop-blur-sm flex items-center justify-center transition-opacity duration-500 ${imagePreview ? 'opacity-0 group-hover:opacity-100' : 'opacity-0'}`}>
                     <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                        Bytt bilde
                     </Button>
                  </div>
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
