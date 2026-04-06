import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageWrapper } from "@/components/page-wrapper";
import { Heart } from "lucide-react";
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
    <PageWrapper className="items-start justify-start py-24 px-6 sm:px-12 relative overflow-x-hidden">

      {/* Decorative background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-warm-champagne/30 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] rounded-full bg-warm-rose/20 blur-[120px]" />
      </div>

      <div className="max-w-2xl mx-auto w-full space-y-16">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="space-y-5"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-card shadow-warm-md flex items-center justify-center">
              <Heart className="w-5 h-5 text-warm-gold" strokeWidth={1.5} />
            </div>
            <span
              className="text-foreground/50 tracking-widest uppercase"
              style={{ fontFamily: "'Lora', serif", fontSize: "11px", letterSpacing: "0.15em" }}
            >
              Careboard
            </span>
          </div>

          <h1
            className="text-foreground leading-[1.15]"
            style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(42px, 7vw, 72px)" }}
          >
            Love,{" "}
            <span style={{ fontStyle: "italic", color: "#B07A60" }}>gathered.</span>
          </h1>

          <p
            className="text-foreground/70 leading-relaxed"
            style={{ fontFamily: "'Lora', serif", fontSize: "18px", maxWidth: "520px" }}
          >
            One calm, private place where everyone's love gathers. Messages. Prayers. Photos from
            better times. The patient opens it whenever they have the energy — and feels everyone
            who loves them, all at once.
          </p>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut", delay: 0.15 }}
        >
          <Link
            href="/opprett"
            className="inline-flex items-center justify-center h-14 px-9 rounded-full font-medium transition-all duration-500 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 shadow-warm-lg hover:shadow-warm-xl hover:-translate-y-0.5 text-base"
            style={{ fontFamily: "'Lora', serif" }}
          >
            Create a Careboard
          </Link>
        </motion.div>

        {/* Body copy */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut", delay: 0.25 }}
          className="space-y-6 border-t border-muted/40 pt-12"
        >
          <p
            className="text-foreground/75 leading-[1.85]"
            style={{ fontFamily: "'Lora', serif", fontSize: "16px" }}
          >
            Because when someone is going through something hard — they need to know that a specific
            human being stopped everything. Someone who has history with them. Who has laughed with
            them. Who has shown up for them before.
          </p>

          <p
            className="text-foreground/75 leading-[1.85]"
            style={{ fontFamily: "'Lora', serif", fontSize: "16px" }}
          >
            Someone who looked through their camera roll, found a photo from a holiday three summers
            ago, and wrote something from the heart just for them.
          </p>

          <p
            className="text-foreground/60 leading-[1.85] italic"
            style={{ fontFamily: "'Lora', serif", fontSize: "16px" }}
          >
            That kind of love does not get lost in a group chat. It does not disappear after 24
            hours. It does not get buried under notifications.
          </p>

          <p
            className="text-foreground/80 leading-[1.85] font-medium"
            style={{ fontFamily: "'Lora', serif", fontSize: "16px" }}
          >
            It lives on the board. Waiting. Warm. Ready to open whenever they have the energy.
          </p>
        </motion.div>

        {/* Closing */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut", delay: 0.35 }}
          className="border-l-2 pl-6 py-2"
          style={{ borderColor: "#C4896A" }}
        >
          <p
            className="leading-[1.9]"
            style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "17px", color: "#8B6B5E" }}
          >
            Just like plants need sunlight to grow — people need love to heal. Careboard is where
            that love is gathered and shared in one beautiful collage for your loved one.
          </p>
        </motion.div>

        {/* Waitlist */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.5 }}
          className="border-t border-muted/40 pt-10 pb-8"
        >
          <p
            className="text-foreground/50 mb-5"
            style={{ fontFamily: "'Lora', serif", fontSize: "13px" }}
          >
            Want to know when we launch new features?
          </p>

          {submitted ? (
            <p
              className="text-foreground/60"
              style={{ fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: "15px" }}
            >
              You're on the list. We'll let you know. ✨
            </p>
          ) : (
            <form onSubmit={handleWaitlistSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md">
              <Input
                type="email"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex-1 bg-white/50 backdrop-blur-sm"
                style={{ fontFamily: "'Lora', serif" }}
              />
              <Button type="submit" variant="secondary" disabled={isSubmitting} className="sm:w-auto w-full">
                {isSubmitting ? "Sending..." : "Join the list"}
              </Button>
            </form>
          )}
        </motion.div>

      </div>
    </PageWrapper>
  );
}
