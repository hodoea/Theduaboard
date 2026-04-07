import { useState, useEffect, useLayoutEffect, useRef, useMemo } from "react";

const BASE = import.meta.env.BASE_URL;

interface SplashScreenProps {
  slug: string;
  boardLoaded: boolean;
  onDismiss: () => void;
  name?: string;
  introFotoUrl?: string | null;
}

type Phase = "splash" | "burst" | "closing";

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

const HEART_COLORS = [
  "#E8A0A0",
  "#D47878",
  "#F0B89A",
  "#C87878",
  "#F5C0C0",
];

interface RainPiece {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  rot: number;
  initialRot: number;
  dx: number;
  color: string;
}

/**
 * Performs the wipe-in → wipe-out transition imperatively in document.body
 * so the animation outlives the React component. Calls onMidpoint when the
 * cream panel fully covers the screen, then slides off to reveal the board.
 */
function runWipeTransition(slug: string, onMidpoint: () => void) {
  const panel = document.createElement("div");
  Object.assign(panel.style, {
    position: "fixed",
    top: "0",
    left: "0",
    height: "100vh",
    width: "0",
    background: "#F5EFE6",
    zIndex: "9500",
    transition: "width 600ms ease-in",
    pointerEvents: "none",
  } as Partial<CSSStyleDeclaration>);
  document.body.appendChild(panel);

  // Force reflow so the transition fires from width:0
  panel.getBoundingClientRect();
  panel.style.width = "100vw";

  // At wipe midpoint: screen fully covered
  const midTimer = setTimeout(() => {
    localStorage.setItem(`careboard_splash_seen_${slug}`, "true");
    onMidpoint();

    // Slide the panel off to the right
    panel.style.transition = "transform 600ms ease-out";
    panel.style.transform = "translateX(100%)";

    // Remove the panel after slide-out completes
    const cleanTimer = setTimeout(() => {
      if (panel.parentNode) panel.parentNode.removeChild(panel);
    }, 650);

    return () => clearTimeout(cleanTimer);
  }, 610);

  return () => clearTimeout(midTimer);
}

export function SplashScreen({ slug, boardLoaded, onDismiss, name, introFotoUrl }: SplashScreenProps) {
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<Phase>("splash");
  const [envelopeScale, setEnvelopeScale] = useState(1);
  const [showLoadingHint, setShowLoadingHint] = useState(false);
  const loadingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  // 50 stable falling heart pieces
  const rainPieces = useMemo<RainPiece[]>(
    () =>
      Array.from({ length: 50 }, (_, i) => ({
        id: i,
        left: rand(0, 100),
        size: rand(14, 26),
        duration: rand(2.5, 5),
        delay: rand(-3, 0),
        rot: rand(-360, 360),
        initialRot: rand(-45, 45),
        dx: rand(-40, 40),
        color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      })),
    []
  );

  // Skip immediately (no flash) for organizers and repeat visitors
  useLayoutEffect(() => {
    const isOrg = localStorage.getItem(`careboard_organizer_${slug}`) === "true";
    const hasSeen = localStorage.getItem(`careboard_splash_seen_${slug}`) === "true";
    if (isOrg || hasSeen) {
      setVisible(false);
      onDismiss();
    }
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Subtle loading hint after 3 s if board still not ready
  useEffect(() => {
    if (!visible) return;
    if (!boardLoaded) {
      loadingTimer.current = setTimeout(() => setShowLoadingHint(true), 3000);
    } else {
      setShowLoadingHint(false);
      if (loadingTimer.current) {
        clearTimeout(loadingTimer.current);
        loadingTimer.current = null;
      }
    }
    return () => {
      if (loadingTimer.current) clearTimeout(loadingTimer.current);
    };
  }, [boardLoaded, visible]);

  // Inject CSS keyframes once on mount
  useEffect(() => {
    const id = "careboard-splash-keyframes";
    if (document.getElementById(id)) return;
    const style = document.createElement("style");
    style.id = id;
    style.textContent = `
      @keyframes kFall {
        0%   { transform: translateY(-40px) translateX(0px) rotate(var(--rot0, 0deg)); opacity: 0.9; }
        50%  { transform: translateY(55vh) translateX(var(--dx)) rotate(calc(var(--rot0, 0deg) + var(--rot) * 0.5)); opacity: 0.85; }
        100% { transform: translateY(115vh) translateX(0px) rotate(calc(var(--rot0, 0deg) + var(--rot))); opacity: 0.5; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      const el = document.getElementById(id);
      if (el) document.head.removeChild(el);
    };
  }, []);

  const handleOpen = () => {
    if (phase !== "splash") return;
    setPhase("burst");

    // Envelope pulse: grow then spring back
    setEnvelopeScale(1.08);
    setTimeout(() => setEnvelopeScale(1), 300);

    // Start wipe at 600 ms after click
    setTimeout(() => {
      setPhase("closing");
      runWipeTransition(slug, () => {
        // midpoint — screen fully covered → reveal board
        onDismiss();
        setVisible(false);
      });
    }, 600);
  };

  if (!visible) return null;

  const firstName = name ? name.split(" ")[0] : null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9000,
        background: "#F5EFE6",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {/* Falling hearts — continuous throughout entire splash sequence */}
      {rainPieces.map(p => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            top: "-40px",
            left: `${p.left}%`,
            fontSize: `${p.size}px`,
            color: p.color,
            pointerEvents: "none",
            userSelect: "none",
            lineHeight: 1,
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
          ♥
        </div>
      ))}

      {/* Envelope + button in flex column */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "20px",
          zIndex: 1,
          transform: `scale(${envelopeScale})`,
          transition: "transform 300ms ease-out",
        }}
      >
        {/* Envelope card with optional name + photo overlay */}
        <div
          style={{
            position: "relative",
            maxWidth: "min(420px, 78vw)",
            width: "100%",
          }}
        >
          <img
            src={`${BASE}images/splash-envelope.png`}
            alt=""
            draggable={false}
            style={{ width: "100%", height: "auto", display: "block", userSelect: "none" }}
          />

          {/* Name + photo overlay on the white card area inside the envelope */}
          {(firstName || introFotoUrl) && (
            <div
              style={{
                position: "absolute",
                top: "8%",
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "6px",
                width: "70%",
                pointerEvents: "none",
              }}
            >
              {introFotoUrl && (
                <img
                  src={introFotoUrl}
                  alt={firstName ?? ""}
                  draggable={false}
                  style={{
                    width: "80px",
                    height: "80px",
                    objectFit: "cover",
                    borderRadius: "12px",
                    boxShadow: "0 2px 12px rgba(90,55,35,0.18)",
                    border: "2px solid rgba(255,255,255,0.8)",
                  }}
                />
              )}
              {firstName && (
                <span
                  style={{
                    fontFamily: "'Caveat', cursive",
                    fontSize: "26px",
                    color: "#4A3728",
                    lineHeight: 1.2,
                    textAlign: "center",
                    letterSpacing: "0.01em",
                  }}
                >
                  {firstName}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Button below envelope in normal flow */}
        <button
          onClick={handleOpen}
          style={{
            fontFamily: "'Cormorant Garamond', 'Playfair Display', serif",
            fontStyle: "italic",
            fontSize: isMobile ? "17px" : "21px",
            color: "#3D2B1F",
            background: "#F5EFE6",
            border: "none",
            borderRadius: "32px",
            padding: "11px 26px",
            cursor: phase === "splash" ? "pointer" : "default",
            boxShadow: "0 4px 20px rgba(90,55,35,0.18), 0 1px 6px rgba(90,55,35,0.10)",
            whiteSpace: "nowrap",
            transition: "transform 200ms ease",
            display: "block",
            margin: "0 auto",
          }}
          onMouseEnter={e => {
            if (phase === "splash")
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.04)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
        >
          Åpne bursdagstavle
        </button>
      </div>

      {/* Subtle loading indicator — appears after 3 s if board not yet ready */}
      {showLoadingHint && !boardLoaded && (
        <div
          style={{
            position: "absolute",
            bottom: "28px",
            right: "28px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <div
            className="animate-spin"
            style={{
              width: "16px",
              height: "16px",
              borderRadius: "50%",
              border: "2px solid rgba(90,55,35,0.15)",
              borderTopColor: "rgba(90,55,35,0.45)",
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
  );
}
