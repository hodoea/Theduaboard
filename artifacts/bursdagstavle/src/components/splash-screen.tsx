import { useState, useEffect, useLayoutEffect, useRef, useMemo } from "react";

const BASE = import.meta.env.BASE_URL;

interface SplashScreenProps {
  slug: string;
  boardLoaded: boolean;
  onDismiss: () => void;
}

type Phase = "splash" | "burst" | "closing";

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

interface FallingPiece {
  size: number;
  x: number;
  driftX: number;
  rotation: number;
  duration: number;
  delay: number;
  opacity: number;
}

function makeFallingPiece(isMobile: boolean): FallingPiece {
  return {
    size: rand(16, isMobile ? 20 : 32),
    x: rand(0, 100),
    driftX: rand(-40, 40),
    rotation: rand(360, 720),
    duration: rand(2500, 5000),
    delay: rand(0, 3000),
    opacity: rand(0.55, 0.9),
  };
}

interface BurstPiece {
  id: number;
  bx: number;
  by: number;
  size: number;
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

export function SplashScreen({ slug, boardLoaded, onDismiss }: SplashScreenProps) {
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<Phase>("splash");
  const [envelopeScale, setEnvelopeScale] = useState(1);
  const [burstPieces, setBurstPieces] = useState<BurstPiece[]>([]);
  const [showLoadingHint, setShowLoadingHint] = useState(false);
  const burstIdRef = useRef(0);
  const loadingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const confettiCount = isMobile ? 40 : 60;

  const fallingPieces = useMemo(
    () => Array.from({ length: confettiCount }, () => makeFallingPiece(isMobile)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        0%   { transform: translateY(0) translateX(0) rotate(0deg); }
        100% { transform: translateY(115vh) translateX(var(--kd)) rotate(var(--kr)); }
      }
      @keyframes kBurst {
        0%   { transform: translate(-50%, -50%) translate(0px, 0px) scale(1); opacity: 1; }
        100% { transform: translate(-50%, -50%) translate(var(--bx), var(--by)) scale(0.4); opacity: 0; }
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

    // Confetti burst from center
    const pieces: BurstPiece[] = Array.from({ length: 40 }, (_, i) => {
      const angle = (i / 40) * 360 * (Math.PI / 180);
      const dist = rand(80, 240);
      return {
        id: burstIdRef.current++,
        bx: Math.cos(angle) * dist,
        by: Math.sin(angle) * dist,
        size: rand(14, 28),
      };
    });
    setBurstPieces(pieces);

    // Envelope pulse: grow then spring back
    setEnvelopeScale(1.08);
    setTimeout(() => setEnvelopeScale(1), 300);

    // Remove burst pieces after 900 ms
    setTimeout(() => setBurstPieces([]), 900);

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
      {/* Falling confetti — loop forever */}
      {fallingPieces.map((p, i) => (
        <img
          key={i}
          src={`${BASE}images/konfetti.png`}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            top: "-40px",
            left: `${p.x}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            objectFit: "cover",
            objectPosition: `${(i * 37) % 80 + 10}% ${(i * 23) % 40 + 10}%`,
            opacity: p.opacity,
            mixBlendMode: "multiply",
            animationName: "kFall",
            animationDuration: `${p.duration}ms`,
            animationDelay: `${p.delay}ms`,
            animationTimingFunction: "linear",
            animationIterationCount: "infinite",
            animationFillMode: "both",
            "--kd": `${p.driftX}px`,
            "--kr": `${p.rotation}deg`,
            pointerEvents: "none",
            userSelect: "none",
          } as React.CSSProperties}
        />
      ))}

      {/* Burst confetti — emitted outward from center on click */}
      {burstPieces.map(p => (
        <img
          key={p.id}
          src={`${BASE}images/konfetti.png`}
          alt=""
          draggable={false}
          style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            width: `${p.size}px`,
            height: `${p.size}px`,
            objectFit: "cover",
            objectPosition: "40% 20%",
            mixBlendMode: "multiply",
            animationName: "kBurst",
            animationDuration: "800ms",
            animationTimingFunction: "ease-out",
            animationFillMode: "both",
            "--bx": `${p.bx}px`,
            "--by": `${p.by}px`,
            pointerEvents: "none",
          } as React.CSSProperties}
        />
      ))}

      {/* Envelope card + button */}
      <div
        style={{
          position: "relative",
          maxWidth: "min(480px, 85vw)",
          width: "100%",
          transform: `scale(${envelopeScale})`,
          transition: "transform 300ms ease-out",
          zIndex: 1,
        }}
      >
        <img
          src={`${BASE}images/splash-envelope.png`}
          alt=""
          draggable={false}
          style={{ width: "100%", height: "auto", display: "block", userSelect: "none" }}
        />
        <button
          onClick={handleOpen}
          style={{
            position: "absolute",
            left: "50%",
            top: "70%",
            transform: "translateX(-50%)",
            fontFamily: "'Cormorant Garamond', 'Playfair Display', serif",
            fontStyle: "italic",
            fontSize: isMobile ? "18px" : "22px",
            color: "#3D2B1F",
            background: "#F5EFE6",
            border: "none",
            borderRadius: "32px",
            padding: "12px 28px",
            cursor: phase === "splash" ? "pointer" : "default",
            boxShadow: "0 4px 20px rgba(90,55,35,0.18), 0 1px 6px rgba(90,55,35,0.10)",
            whiteSpace: "nowrap",
            transition: "transform 200ms ease",
            zIndex: 2,
          }}
          onMouseEnter={e => {
            if (phase === "splash")
              (e.currentTarget as HTMLButtonElement).style.transform = "translateX(-50%) scale(1.04)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.transform = "translateX(-50%) scale(1)";
          }}
        >
          Åpne gave 🎁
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
