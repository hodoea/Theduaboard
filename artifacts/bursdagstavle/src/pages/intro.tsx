import { useState, useEffect, useRef, useMemo } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetTavle } from "@/hooks/use-bursdag";
import { getGetTavleQueryKey } from "@workspace/api-client-react";

const BASE = import.meta.env.BASE_URL;

type EnvelopePhase = "closed" | "opening" | "open";

const HEART_COLORS = [
  "#E8967A", // salmon coral
  "#E07A62", // deeper coral
  "#EDA98C", // light peach
  "#D4785A", // warm terracotta
];
const DOT_COLORS = ["#F5D5C0", "#F0E0C8", "#EDD5B8"];

interface RainPiece {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  rot: number;
  dx: number;
  color: string;
  initialRot: number;
  type: "heart" | "dot";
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
  const splashMessage = board?.splash_message ?? "Hope this careboard cheers you up 💛";

  const { displayed: displayedName, done: nameDone } = useTypewriter(name, 70, startNameTyping && !!name);
  const { displayed: displayedMessage } = useTypewriter(splashMessage, 70, startMessageTyping && !!splashMessage);

  const rainPieces = useMemo<RainPiece[]>(
    () =>
      Array.from({ length: 55 }, (_, i) => {
        const type: "heart" | "dot" = i < 35 ? "heart" : "dot";
        const size = type === "heart" ? rand(14, 32) : rand(3, 7);
        return {
          id: i,
          left: rand(0, 100),
          size,
          duration: rand(2.5, 5),
          delay: rand(-4, 0),
          rot: rand(-360, 360),
          dx: rand(-40, 40),
          color: type === "heart"
            ? HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)]
            : DOT_COLORS[Math.floor(Math.random() * DOT_COLORS.length)],
          initialRot: rand(-30, 30),
          type,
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
      {/* Falling hearts rain — behind envelope (z-index 1) */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 1,
        }}
      >
        {rainPieces.map(p =>
          p.type === "dot" ? (
            <div
              key={p.id}
              style={{
                position: "absolute",
                top: "-20px",
                left: `${p.left}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                background: p.color,
                borderRadius: "50%",
                opacity: 0.75,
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
          ) : (
            <svg
              key={p.id}
              viewBox="0 0 24 24"
              style={{
                position: "absolute",
                top: "-40px",
                left: `${p.left}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                overflow: "visible",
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
            >
              <path
                d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z"
                fill={p.color}
              />
            </svg>
          )
        )}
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
