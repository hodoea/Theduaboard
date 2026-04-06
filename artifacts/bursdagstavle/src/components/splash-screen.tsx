import { useState, useEffect, useRef } from "react";

const BASE = import.meta.env.BASE_URL;

interface SplashScreenProps {
  slug: string;
  pasientNavn?: string;
  splashMessage?: string;
  onDismiss: () => void;
}

type Phase =
  | "closed"
  | "opening"
  | "open"
  | "typing-name"
  | "typing-msg"
  | "button"
  | "revealing";

function runRevealAnimation(slug: string, onDone: () => void) {
  const panel = document.createElement("div");
  Object.assign(panel.style, {
    position: "fixed",
    inset: "0",
    background: "#F5EFE6",
    zIndex: "9999",
    transition: "clip-path 700ms ease-in-out",
    clipPath: "inset(0 0 0 0)",
    pointerEvents: "none",
  } as Partial<CSSStyleDeclaration>);
  document.body.appendChild(panel);

  panel.getBoundingClientRect();
  panel.style.clipPath = "inset(0 0 0 100%)";

  const cleanup = setTimeout(() => {
    localStorage.setItem(`careboard_splash_seen_${slug}`, "true");
    if (panel.parentNode) panel.parentNode.removeChild(panel);
    onDone();
  }, 750);

  return () => clearTimeout(cleanup);
}

export function SplashScreen({
  slug,
  pasientNavn,
  splashMessage = "Happy Birthday 🎂",
  onDismiss,
}: SplashScreenProps) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [closedOpacity, setClosedOpacity] = useState(0);
  const [openingOpacity, setOpeningOpacity] = useState(0);
  const [openOpacity, setOpenOpacity] = useState(0);
  const [konfettiOpacity, setKonfettiOpacity] = useState(0);
  const [konfettiY, setKonfettiY] = useState(0);
  const [splashOpacity, setSplashOpacity] = useState(1);
  const [typedName, setTypedName] = useState("");
  const [typedMsg, setTypedMsg] = useState("");
  const [showButton, setShowButton] = useState(false);
  const konfettiStartRef = useRef<number | null>(null);
  const konfettiRaf = useRef<number | null>(null);

  const isMobile = window.innerWidth < 768;
  const envelopeWidth = isMobile ? 300 : 400;

  // Phase 1 → 2 → 3 timer sequence (runs once on mount)
  useEffect(() => {
    // Tiny delay so the DOM is ready, then fade in closed envelope
    const t1 = setTimeout(() => setClosedOpacity(1), 50);

    // After ~1 second total: crossfade to "opening"
    const t2 = setTimeout(() => {
      setPhase("opening");
      setOpeningOpacity(1);
    }, 1050);

    // After another 0.8 s: crossfade to "open" + start konfetti
    const t3 = setTimeout(() => {
      setPhase("open");
      setOpenOpacity(1);
      setKonfettiOpacity(0.9);
    }, 1850);

    // After open crossfade (400 ms): start typing name
    const t4 = setTimeout(() => {
      setPhase("typing-name");
    }, 2250);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, []);

  // Konfetti Y animation (0 → 60px over 3 s), then fade out
  useEffect(() => {
    const activePhases: Phase[] = ["open", "typing-name", "typing-msg", "button"];
    if (!activePhases.includes(phase)) return;
    if (konfettiStartRef.current !== null) return; // already running

    konfettiStartRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - (konfettiStartRef.current ?? now);
      if (elapsed < 3000) {
        setKonfettiY((elapsed / 3000) * 60);
        konfettiRaf.current = requestAnimationFrame(tick);
      } else {
        setKonfettiY(60);
        setKonfettiOpacity(0); // fade out over 1 s (CSS transition handles it)
      }
    };
    konfettiRaf.current = requestAnimationFrame(tick);

    return () => {
      if (konfettiRaf.current !== null) cancelAnimationFrame(konfettiRaf.current);
    };
  }, [phase]);

  // Typewriter: name — waits for pasientNavn to arrive
  useEffect(() => {
    if (phase !== "typing-name" || !pasientNavn) return;
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setTypedName(pasientNavn.slice(0, i));
      if (i >= pasientNavn.length) {
        clearInterval(timer);
        // Wait 400 ms then start message
        setTimeout(() => setPhase("typing-msg"), 400);
      }
    }, 80);
    return () => clearInterval(timer);
  }, [phase, pasientNavn]);

  // Typewriter: splash message
  useEffect(() => {
    if (phase !== "typing-msg") return;
    const msg = splashMessage || "Happy Birthday 🎂";
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setTypedMsg(msg.slice(0, i));
      if (i >= msg.length) {
        clearInterval(timer);
        // Wait 600 ms then show button
        setTimeout(() => {
          setPhase("button");
          setShowButton(true);
        }, 600);
      }
    }, 80);
    return () => clearInterval(timer);
  }, [phase, splashMessage]);

  const handleReveal = () => {
    if (phase !== "button") return;
    setPhase("revealing");
    setSplashOpacity(0);
    runRevealAnimation(slug, onDismiss);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9000,
        background: "#F5EFE6",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 0,
        opacity: splashOpacity,
        transition: splashOpacity === 0 ? "opacity 400ms ease" : undefined,
      }}
    >
      {/* Konfetti overlay */}
      <img
        src={`${BASE}images/konfetti.png`}
        alt=""
        draggable={false}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: konfettiOpacity,
          transform: `translateY(${konfettiY}px)`,
          pointerEvents: "none",
          zIndex: 1,
          transition: "opacity 1000ms ease",
        }}
      />

      {/* Envelope stack */}
      <div
        style={{
          position: "relative",
          width: envelopeWidth,
          zIndex: 2,
          transform: "rotate(-3deg)",
          filter: "drop-shadow(0 8px 32px rgba(0,0,0,0.14))",
        }}
      >
        {/* Invisible placeholder — tallest image (3) sets container height */}
        <img
          src={`${BASE}images/envelope-open.png`}
          alt=""
          draggable={false}
          style={{ width: "100%", visibility: "hidden", display: "block" }}
        />

        {/* Closed */}
        <img
          src={`${BASE}images/envelope-closed.png`}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "bottom center",
            opacity: closedOpacity,
            transition: "opacity 600ms ease",
            mixBlendMode: "multiply",
          }}
        />

        {/* Opening */}
        <img
          src={`${BASE}images/envelope-opening.png`}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "bottom center",
            opacity: openingOpacity,
            transition: "opacity 400ms ease",
            mixBlendMode: "multiply",
          }}
        />

        {/* Open */}
        <img
          src={`${BASE}images/envelope-open.png`}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "bottom center",
            opacity: openOpacity,
            transition: "opacity 400ms ease",
            mixBlendMode: "multiply",
          }}
        />

        {/* Text overlay on white card — visible once open */}
        {(typedName || typedMsg) && (
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "55%",
              transform: "translateX(-50%)",
              textAlign: "center",
              width: "68%",
              pointerEvents: "none",
              zIndex: 3,
            }}
          >
            {typedName && (
              <div
                style={{
                  fontFamily: "'Caveat', cursive",
                  fontSize: isMobile ? "26px" : "34px",
                  color: "#3D3530",
                  lineHeight: 1.15,
                  letterSpacing: "0.02em",
                }}
              >
                {typedName}
              </div>
            )}
            {typedMsg && (
              <div
                style={{
                  fontFamily: "'Caveat', cursive",
                  fontSize: "17px",
                  color: "#6B5B53",
                  marginTop: "4px",
                  lineHeight: 1.2,
                  letterSpacing: "0.01em",
                }}
              >
                {typedMsg}
              </div>
            )}
          </div>
        )}
      </div>

      {/* "Open your gift" button — appears after message is written */}
      {showButton && (
        <button
          onClick={handleReveal}
          className="animate-pulse-soft"
          style={{
            marginTop: "36px",
            fontFamily: "'Cormorant Garamond', 'Playfair Display', serif",
            fontStyle: "italic",
            fontSize: "20px",
            color: "white",
            background: "#D4A853",
            border: "none",
            borderRadius: "32px",
            padding: "14px 40px",
            cursor: "pointer",
            boxShadow: "0 4px 24px rgba(212,168,83,0.45), 0 1px 6px rgba(212,168,83,0.25)",
            zIndex: 4,
            animation: "softPulse 2s ease-in-out infinite",
          }}
        >
          Open your gift 🎁
        </button>
      )}

      {/* softPulse keyframe */}
      <style>{`
        @keyframes softPulse {
          0%, 100% { transform: scale(1); }
          50%       { transform: scale(1.03); }
        }
      `}</style>
    </div>
  );
}
