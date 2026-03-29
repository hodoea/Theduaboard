import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageWrapper } from "@/components/page-wrapper";
import { Sparkles, Heart } from "lucide-react";
import { getAssetUrl } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Landing() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    setIsSubmitting(true);
    try {
      const formUrl = "https://docs.google.com/forms/d/e/1FAIpQLSfAQcjUMXtrTgE5jLha17xbgMJFqXRFUtmTfjjHYt7YTQSuFw/formResponse";
      const data = new FormData();
      data.append("entry.639129181", email);
      
      // Silent POST using no-cors
      await fetch(formUrl, {
        method: "POST",
        mode: "no-cors",
        body: data,
      });
      
      setSubmitted(true);
      setEmail("");
    } catch (error) {
      console.error("Failed to submit to waitlist", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageWrapper className="items-center justify-center py-20 px-6 sm:px-12 relative">
      
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-warm-champagne/30 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] rounded-full bg-warm-rose/20 blur-[120px]" />
      </div>

      <div className="max-w-3xl mx-auto text-center space-y-12">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="w-32 h-32 mx-auto rounded-full bg-card shadow-warm-lg flex items-center justify-center mb-8 relative"
        >
          <div className="absolute inset-0 rounded-full border border-warm-gold/20 animate-pulse" style={{ animationDuration: '4s' }} />
          <Heart className="w-12 h-12 text-warm-gold" strokeWidth={1.5} />
        </motion.div>

        <div className="space-y-6">
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-display text-foreground leading-[1.1] text-balance">
            En hel gjeng som feirer deg — <span className="italic text-warm-gold">samlet på ett sted.</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Bursdager fortjener mer enn en melding som forsvinner innen midnatt. Bursdagstavle samler alles kjærlighet på ett varmt, vakkert sted.
          </p>
        </div>

        <div className="pt-4 pb-12">
          <Link href="/opprett" className="inline-flex items-center justify-center h-16 px-10 rounded-full font-medium transition-all duration-500 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none bg-primary text-primary-foreground hover:bg-primary/90 shadow-warm-lg hover:shadow-warm-xl hover:-translate-y-1 text-lg group">
            Opprett en bursdagstavle
            <Sparkles className="ml-3 w-5 h-5 group-hover:rotate-12 transition-transform duration-700" />
          </Link>
        </div>

        <div className="max-w-md mx-auto pt-16 border-t border-muted/50">
          <h3 className="font-display text-xl mb-4 text-foreground/80">Vil du vite når vi lanserer nye funksjoner?</h3>
          
          <AnimateHeight>
            {submitted ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-accent/10 border border-accent/20 rounded-2xl p-6 text-accent"
              >
                <p className="font-medium">Du er på listen. Vi gir deg beskjed. ✨</p>
              </motion.div>
            ) : (
              <form onSubmit={handleWaitlistSubmit} className="flex flex-col sm:flex-row gap-3">
                <Input
                  type="email"
                  placeholder="Din e-postadresse"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="flex-1 bg-white/50 backdrop-blur-sm"
                />
                <Button type="submit" variant="secondary" disabled={isSubmitting} className="sm:w-auto w-full">
                  {isSubmitting ? "Sender..." : "Bli med på listen"}
                </Button>
              </form>
            )}
          </AnimateHeight>
        </div>
      </div>
    </PageWrapper>
  );
}

function AnimateHeight({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden transition-all duration-700 ease-in-out">
      {children}
    </div>
  );
}
