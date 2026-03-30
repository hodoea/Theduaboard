import { Link } from "wouter";

function BotanicalLeaf({ mirrored = false }: { mirrored?: boolean }) {
  const petal = "M 0 0 C -8 -18 -8 -52 0 -76 C 8 -52 8 -18 0 0";
  return (
    <svg
      width="90"
      height="90"
      viewBox="-60 -100 120 105"
      style={{ overflow: "visible", display: "block", transform: mirrored ? "scaleX(-1)" : undefined }}
    >
      <path d={petal} fill="#C4896A" transform="rotate(-48) scale(1)"    opacity="0.65" />
      <path d={petal} fill="#D4A898" transform="rotate(-30) scale(1.18)" opacity="0.78" />
      <path d={petal} fill="#C4896A" transform="rotate(-12) scale(1.25)" opacity="0.72" />
      <path d={petal} fill="#D4A898" transform="rotate(6)  scale(1.15)" opacity="0.78" />
      <path d={petal} fill="#C4896A" transform="rotate(22) scale(1.0)"   opacity="0.62" />
    </svg>
  );
}

export default function NotFound() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
      style={{ background: "#FAF7F2" }}
    >
      {/* Wordmark */}
      <div className="mb-10">
        <span
          style={{
            fontFamily: "'Playfair Display', serif",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: "clamp(22px, 4vw, 32px)",
            color: "#C4896A",
            letterSpacing: "0.01em",
          }}
        >
          Bursdagstavle
        </span>
      </div>

      {/* Botanical illustration */}
      <div className="flex items-end justify-center gap-2 mb-8" style={{ height: "100px" }}>
        <BotanicalLeaf />
        <div
          className="rounded-full border-4 border-white flex-shrink-0 overflow-hidden"
          style={{
            width: "72px",
            height: "72px",
            background: "#F5EDE4",
            boxShadow: "0 4px 16px rgba(90,55,35,0.15)",
            marginBottom: "8px",
          }}
        >
          <svg viewBox="0 0 72 72" width="72" height="72" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="36" cy="36" r="36" fill="#F5EDE4" />
            <path d="M36 50 C36 50 22 38 22 28 C22 21 28 17 36 22 C44 17 50 21 50 28 C50 38 36 50 36 50Z" fill="#D4A898" opacity="0.7" />
          </svg>
        </div>
        <BotanicalLeaf mirrored />
      </div>

      {/* Heading */}
      <h1
        style={{
          fontFamily: "'Playfair Display', serif",
          fontStyle: "italic",
          fontWeight: 700,
          fontSize: "clamp(28px, 5vw, 42px)",
          color: "#3D3530",
          marginBottom: "16px",
          lineHeight: 1.25,
        }}
      >
        Denne tavlen finnes ikke
      </h1>

      {/* Subtext */}
      <p
        className="max-w-sm mx-auto mb-10"
        style={{
          fontFamily: "'Lora', serif",
          fontStyle: "italic",
          fontSize: "16px",
          color: "#8B7355",
          lineHeight: 1.7,
        }}
      >
        Kanskje lenken er feil, eller tavlen har blitt fjernet.
      </p>

      {/* CTA link */}
      <Link href="/"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          fontFamily: "'Lora', serif",
          fontStyle: "italic",
          fontSize: "16px",
          color: "#C4896A",
          border: "1.5px solid #C4896A",
          borderRadius: "999px",
          padding: "10px 28px",
          textDecoration: "none",
          background: "transparent",
          transition: "background 0.2s ease, color 0.2s ease",
        }}
        onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => {
          e.currentTarget.style.background = "#C4896A";
          e.currentTarget.style.color = "#FAF7F2";
        }}
        onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.color = "#C4896A";
        }}
      >
        Opprett din egen tavle →
      </Link>
    </div>
  );
}
