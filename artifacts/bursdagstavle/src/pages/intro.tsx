import { useState, useEffect, useRef, useMemo } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";

const BASE = import.meta.env.BASE_URL;

type EnvelopePhase = "closed" | "opening" | "open";

const CONFETTI_COLORS = [
  "#F5C060", // warm golden
  "#E8A830", // deep golden
  "#E8A0A0", // blush rose
  "#D47878", // deep blush
  "#F0B89A", // soft coral
];

interface RainPiece {
  id: number;
  left: number;
  width: number;
  height: number;
  duration: number;
  delay: number;
  rot: number;
  dx: number;
  color: string;
  initialRot: number;
  isSquare: boolean;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function useTypewriter(text: string, charDelay: number, startAt: boolean) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);
  const indexRef = useRef(0);

  useEffect(() => {
    if (!startAt || !text) return;
    indexRef.current = 0;
    setDisplayed("");
    setDone(false);

    const interval = setInterval(() => {
      indexRef.current += 1;
      setDisplayed(text.slice(0, indexRef.current));
      if (indexRef.current >= text.length) {
        clearInterval(interval);
        setDone(true);
      }
    }, charDelay);

    return () => clearInterval(interval);
  }, [text, charDelay, startAt]);

  return { displayed, done };
}

export default function IntroPage() {
  const [, params] = useRoute("/intro/:slug");
  const [, setLocation] = useLocation();
  const slug = params?.slug ?? "";

  const { data: board, isLoading, isError } = useGetTavle(slug, {
    query: {
      enabled: !!slug,
      queryKey: getGetTavleQueryKey(slug),
    },
  });

  const [envelopePhase, setEnvelopePhase] = useState<EnvelopePhase>("closed");
  const [envelopeVisible, setEnvelopeVisible] = useState(false);
  const [startNameTyping, setStartNameTyping] = useState(false);
  const [startMessageTyping, setStartMessageTyping] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const [buttonOpacity, setButtonOpacity] = useState(0);

  const name = board?.pasientNavn ?? "";
  const splashMessage = board?.splash_message ?? "hope this cheers you up 💛";

  const { displayed: displayedName, done: nameDone } = useTypewriter(name, 70, startNameTyping && !!name);
  const { displayed: displayedMessage } = useTypewriter(splashMessage, 70, startMessageTyping && !!splashMessage);

  const rainPieces = useMemo<RainPiece[]>(
    () =>
      Array.from({ length: 60 }, (_, i) => {
        const isSquare = Math.random() < 0.3;
        const w = rand(8, 16);
        return {
          id: i,
          left: rand(0, 100),
          width: w,
          height: isSquare ? w : rand(4, 10),
          duration: rand(2.5, 5),
          delay: rand(-3, 0),
          rot: rand(-720, 720),
          dx: rand(-40, 40),
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          initialRot: rand(-45, 45),
          isSquare,
        };
      }),
    []
  );

  useEffect(() => {
    if (!slug) return;

    const t1 = setTimeout(() => setEnvelopeVisible(true), 100);
    const t2 = setTimeout(() => setEnvelopePhase("opening"), 1500);
    const t3 = setTimeout(() => setEnvelopePhase("open"), 2500);
    const t5 = setTimeout(() => setStartNameTyping(true), 3500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t5);
    };
  }, [slug]);

  useEffect(() => {
    if (nameDone) setStartMessageTyping(true);
  }, [nameDone]);

  useEffect(() => {
    if (!startMessageTyping) return;
    const totalDuration = splashMessage.length * 70 + 400;
    const timer = setTimeout(() => {
      setShowButton(true);
      requestAnimationFrame(() => setTimeout(() => setButtonOpacity(1), 50));
    }, totalDuration);
    return () => clearTimeout(timer);
  }, [startMessageTyping, splashMessage]);

  if (isError) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#F5EFE6",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p style={{ fontFamily: "'Lora', serif", color: "#5A3723", fontSize: "16px" }}>
          Fant ikke bursdagstavlen.
        </p>
      </div>
    );
  }

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F5EFE6",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Confetti rain — behind envelope (z-index 1) */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 1,
        }}
      >
        {rainPieces.map(p => (
          <div
            key={p.id}
            style={{
              position: "absolute",
              top: "-40px",
              left: `${p.left}%`,
              width: `${p.width}px`,
              height: `${p.height}px`,
              background: p.color,
              borderRadius: p.isSquare ? "2px" : "3px",
              opacity: 0.88,
              animationName: "kFall",
              animationDuration: `${p.duration}s`,
              animationTimingFunction: "linear",
              animationDelay: `${p.delay}s`,
              animationIterationCount: "infinite",
              animationFillMode: "both",
              "--rot": `${p.rot}deg`,
              "--rot0": `${p.initialRot}deg`,
              "--dx": `${p.dx}px`,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* Envelope + text overlay + button — above confetti (z-index 5) */}
      <div
        style={{
          position: "relative",
          zIndex: 5,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "100%",
          maxWidth: "480px",
          padding: "0 24px",
        }}
      >
        {/* Envelope image stack with text overlaid on the card */}
        <div
          style={{
            position: "relative",
            width: "min(360px, 80vw)",
            opacity: envelopeVisible ? 1 : 0,
            transform: envelopeVisible ? "scale(1) rotate(-2deg)" : "scale(0.92) rotate(-2deg)",
            transition: "opacity 0.6s ease-out, transform 0.6s ease-out",
          }}
        >
          {/* Open image: in flow to set container height */}
          <img
            src={`${BASE}images/envelope-open.png`}
            alt=""
            draggable={false}
            style={{
              width: "100%",
              height: "auto",
              display: "block",
              userSelect: "none",
              opacity: envelopePhase === "open" ? 1 : 0,
              transition: "opacity 1s ease-in-out",
            }}
          />

          {/* Closed image overlaid */}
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
              userSelect: "none",
              opacity: envelopePhase === "closed" ? 1 : 0,
              transition: "opacity 1s ease-in-out",
            }}
          />

          {/* Opening image overlaid */}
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
              userSelect: "none",
              opacity: envelopePhase === "opening" ? 1 : 0,
              transition: "opacity 1s ease-in-out",
            }}
          />

          {/* Text centered on the white paper card area */}
          {startNameTyping && (
            <div
              style={{
                position: "absolute",
                top: "18%",
                bottom: "42%",
                left: "10%",
                right: "10%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                pointerEvents: "none",
              }}
            >
              <p
                style={{
                  fontFamily: "'Caveat', cursive",
                  fontSize: "clamp(22px, 6vw, 46px)",
                  color: "#3D2B1F",
                  lineHeight: 1.1,
                  margin: 0,
                }}
              >
                {displayedName ? `To ${displayedName}` : ""}
                {!nameDone && <span style={{ opacity: 0.4 }}>|</span>}
              </p>

              {(startMessageTyping || displayedMessage) && (
                <p
                  style={{
                    fontFamily: "'Caveat', cursive",
                    fontSize: "clamp(15px, 4vw, 28px)",
                    color: "#6A4030",
                    margin: "4px 0 0",
                    lineHeight: 1.2,
                  }}
                >
                  {displayedMessage}
                </p>
              )}
            </div>
          )}
        </div>

        {/* CTA button */}
        {showButton && (
          <button
            onClick={() => setLocation(`/tavle/${slug}`)}
            style={{
              marginTop: "28px",
              fontFamily: "'Cormorant Garamond', 'Playfair Display', serif",
              fontStyle: "italic",
              fontSize: isMobile ? "17px" : "21px",
              color: "#3D2B1F",
              background: "#F5EFE6",
              border: "none",
              borderRadius: "32px",
              padding: "11px 26px",
              boxShadow: "0 4px 20px rgba(90,55,35,0.18), 0 1px 6px rgba(90,55,35,0.10)",
              whiteSpace: "nowrap",
              cursor: "pointer",
              opacity: buttonOpacity,
              transition: "opacity 0.8s ease, transform 200ms ease",
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.04)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)"; }}
          >
            Open careboard 🌿
          </button>
        )}

        {isLoading && !name && (
          <div
            style={{
              marginTop: "24px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <div
              style={{
                width: "16px",
                height: "16px",
                borderRadius: "50%",
                border: "2px solid rgba(90,55,35,0.15)",
                borderTopColor: "rgba(90,55,35,0.45)",
                animation: "spin 1s linear infinite",
              }}
            />
            <span
              style={{
                fontFamily: "'Lora', serif",
                fontStyle: "italic",
                fontSize: "12px",
                color: "rgba(90,55,35,0.5)",
              }}
            >
              Laster…
            </span>
          </div>
        )}
      </div>

      <style>{`
        @keyframes kFall {
          0%   { transform: translateY(-40px) translateX(0px) rotate(var(--rot0)); opacity: 0.9; }
          50%  { transform: translateY(55vh) translateX(var(--dx)) rotate(calc(var(--rot0) + var(--rot) * 0.5)); opacity: 0.8; }
          100% { transform: translateY(115vh) translateX(0px) rotate(calc(var(--rot0) + var(--rot))); opacity: 0.5; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
