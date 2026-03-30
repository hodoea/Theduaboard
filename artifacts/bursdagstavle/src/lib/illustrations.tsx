export type IllustrasjonNavn = "blomsterbukett" | "stjernehimmel" | "kaffekos" | "bølger";

export const ALLE_ILLUSTRASJONER: IllustrasjonNavn[] = [
  "blomsterbukett",
  "stjernehimmel",
  "kaffekos",
  "bølger",
];

export function tilfeldigIllustrasjon(): IllustrasjonNavn {
  return ALLE_ILLUSTRASJONER[Math.floor(Math.random() * ALLE_ILLUSTRASJONER.length)];
}

export function Illustrasjon({
  navn,
  className,
}: {
  navn: IllustrasjonNavn | string | null | undefined;
  className?: string;
}) {
  switch (navn) {
    case "blomsterbukett": return <Blomsterbukett className={className} />;
    case "stjernehimmel": return <Stjernehimmel className={className} />;
    case "kaffekos": return <Kaffekos className={className} />;
    case "bølger": return <Bølger className={className} />;
    default: return <BotaniskPlassholder className={className} />;
  }
}

export function BotaniskPlassholder({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect width="300" height="300" fill="#F5EDE4" />
      <path d="M150 260 Q148 200 150 150 Q152 100 148 60" stroke="#8B6B5E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M150 180 Q120 160 100 140" stroke="#8B6B5E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M150 160 Q178 140 198 118" stroke="#8B6B5E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <ellipse cx="92" cy="132" rx="22" ry="12" fill="#C4A882" opacity="0.7" transform="rotate(-30 92 132)" />
      <ellipse cx="108" cy="148" rx="18" ry="10" fill="#D4BFA0" opacity="0.6" transform="rotate(-20 108 148)" />
      <ellipse cx="204" cy="112" rx="22" ry="11" fill="#C4A882" opacity="0.7" transform="rotate(20 204 112)" />
      <ellipse cx="185" cy="128" rx="16" ry="9" fill="#D4BFA0" opacity="0.6" transform="rotate(15 185 128)" />
      <circle cx="150" cy="58" r="18" fill="#E8C8B8" opacity="0.8" />
      <circle cx="150" cy="58" r="10" fill="#D4A5A0" opacity="0.9" />
      <path d="M150 120 Q130 108 122 96" stroke="#8B6B5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="116" cy="90" rx="14" ry="8" fill="#C4A882" opacity="0.6" transform="rotate(-40 116 90)" />
      <path d="M150 100 Q168 88 174 76" stroke="#8B6B5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="178" cy="70" rx="14" ry="8" fill="#C4A882" opacity="0.6" transform="rotate(30 178 70)" />
      <path d="M150 220 Q128 212 118 200" stroke="#8B6B5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="112" cy="196" rx="16" ry="8" fill="#D4BFA0" opacity="0.55" transform="rotate(-25 112 196)" />
      <path d="M150 210 Q172 200 182 190" stroke="#8B6B5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <ellipse cx="186" cy="186" rx="14" ry="8" fill="#D4BFA0" opacity="0.55" transform="rotate(20 186 186)" />
    </svg>
  );
}

function Blomsterbukett({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect width="300" height="300" fill="#FDF6F0" />
      {/* Stems */}
      <path d="M150 270 Q145 230 140 200 Q135 175 130 155" stroke="#8B6B5E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M150 270 Q153 232 155 205 Q158 180 157 160" stroke="#8B6B5E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M150 270 Q158 228 165 198 Q172 170 175 150" stroke="#8B6B5E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M150 270 Q140 232 128 205 Q116 178 110 158" stroke="#8B6B5E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* Leaves */}
      <ellipse cx="136" cy="196" rx="14" ry="7" fill="#B5A88A" opacity="0.7" transform="rotate(-35 136 196)" />
      <ellipse cx="160" cy="186" rx="12" ry="6" fill="#B5A88A" opacity="0.65" transform="rotate(25 160 186)" />
      <ellipse cx="120" cy="178" rx="12" ry="6" fill="#C4A882" opacity="0.6" transform="rotate(-45 120 178)" />
      {/* Rose bloom center-left */}
      <circle cx="128" cy="145" r="22" fill="#E8C0B8" opacity="0.6" />
      <circle cx="128" cy="145" r="15" fill="#D4A5A0" opacity="0.8" />
      <circle cx="128" cy="145" r="9" fill="#C49090" opacity="0.9" />
      <circle cx="128" cy="145" r="5" fill="#B07878" opacity="0.8" />
      {/* Daisy center */}
      <circle cx="172" cy="140" r="8" fill="#D4C08A" opacity="0.9" />
      {[0,45,90,135,180,225,270,315].map((a, i) => (
        <ellipse key={i} cx={172 + 15 * Math.cos(a * Math.PI / 180)} cy={140 + 15 * Math.sin(a * Math.PI / 180)} rx="7" ry="4" fill="#FAE8D8" opacity="0.85" transform={`rotate(${a} ${172 + 15 * Math.cos(a * Math.PI / 180)} ${140 + 15 * Math.sin(a * Math.PI / 180)})`} />
      ))}
      {/* Small pink bud */}
      <ellipse cx="107" cy="148" rx="14" ry="18" fill="#EAC8C0" opacity="0.75" />
      <ellipse cx="107" cy="138" rx="10" ry="10" fill="#D4A5A0" opacity="0.8" />
      {/* Lavender sprig */}
      <path d="M157 152 Q160 130 162 110 Q163 90 162 75" stroke="#9E8BAA" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {[80, 90, 100, 110, 120, 130, 140].map((y, i) => (
        <ellipse key={i} cx={162 + (i % 2 === 0 ? 7 : -7)} cy={y} rx="5" ry="4" fill="#C4B0D0" opacity="0.7" />
      ))}
      {/* Ribbon at base */}
      <path d="M125 270 Q150 260 175 270" stroke="#D4A5A0" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M135 270 Q125 280 130 286 Q135 292 142 285 Q150 278 150 270" fill="#EAC8C0" opacity="0.8" />
      <path d="M165 270 Q175 280 170 286 Q165 292 158 285 Q150 278 150 270" fill="#EAC8C0" opacity="0.8" />
    </svg>
  );
}

function Stjernehimmel({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="sky" cx="50%" cy="70%" r="80%">
          <stop offset="0%" stopColor="#3D3058" />
          <stop offset="60%" stopColor="#2A2245" />
          <stop offset="100%" stopColor="#1A1530" />
        </radialGradient>
        <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF8E8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F0D898" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#sky)" />
      {/* Moon glow */}
      <circle cx="220" cy="70" r="45" fill="url(#moonGlow)" opacity="0.5" />
      {/* Moon */}
      <circle cx="220" cy="70" r="28" fill="#FFF0C0" opacity="0.92" />
      <circle cx="233" cy="63" r="22" fill="#2A2245" opacity="0.9" />
      {/* Stars — warm gold */}
      {[
        [40, 40], [80, 25], [130, 35], [60, 80], [170, 55], [100, 110],
        [50, 130], [155, 95], [25, 165], [85, 150], [195, 130], [240, 110],
        [270, 40], [260, 160], [145, 170], [30, 210], [110, 195], [200, 195],
        [75, 240], [170, 230], [250, 220], [130, 255], [45, 275], [230, 270],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2 : i % 3 === 1 ? 1.5 : 1} fill="#F0D898" opacity={0.4 + (i % 5) * 0.12} />
      ))}
      {/* Larger glowing stars */}
      {[[40, 40], [130, 35], [155, 95], [270, 40], [45, 275]].map(([x, y], i) => (
        <circle key={`g${i}`} cx={x} cy={y} r={3.5} fill="#FFF8D8" opacity="0.85" />
      ))}
      {/* Milky way sweep */}
      <path d="M0 180 Q80 140 160 170 Q240 200 300 160" stroke="#C8B8D8" strokeWidth="30" fill="none" opacity="0.08" />
      {/* Rolling hills silhouette */}
      <path d="M0 260 Q50 230 100 245 Q150 260 200 235 Q250 215 300 240 L300 300 L0 300Z" fill="#241E3A" opacity="0.85" />
    </svg>
  );
}

function Kaffekos({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect width="300" height="300" fill="#FAF0E6" />
      {/* Table surface */}
      <path d="M0 230 Q150 210 300 230 L300 300 L0 300Z" fill="#E8D5C0" opacity="0.9" />
      {/* Saucer */}
      <ellipse cx="150" cy="230" rx="68" ry="12" fill="#D4BFA0" opacity="0.85" />
      <ellipse cx="150" cy="227" rx="62" ry="10" fill="#C9B090" opacity="0.6" />
      {/* Cup */}
      <path d="M108 180 Q105 220 118 228 Q150 236 182 228 Q195 220 192 180Z" fill="#DCC9A8" opacity="0.95" />
      <path d="M112 183 Q110 218 120 226 Q150 233 180 226 Q190 218 188 183Z" fill="#E8D8BC" opacity="0.9" />
      {/* Handle */}
      <path d="M192 195 Q218 195 218 208 Q218 222 192 220" stroke="#C4A882" strokeWidth="8" fill="none" strokeLinecap="round" />
      {/* Coffee surface inside cup */}
      <ellipse cx="150" cy="184" rx="38" ry="8" fill="#8B5A3A" opacity="0.7" />
      <ellipse cx="150" cy="184" rx="28" ry="5" fill="#A0694A" opacity="0.6" />
      {/* Steam wisps */}
      <path d="M130 170 Q126 148 132 130 Q138 112 134 95" stroke="#C4A882" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.55" />
      <path d="M150 165 Q146 143 152 125 Q158 107 154 90" stroke="#C4A882" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.55" />
      <path d="M170 170 Q166 148 172 130 Q178 112 174 95" stroke="#C4A882" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.55" />
      {/* Small star cookie */}
      <polygon points="240,180 244,195 260,195 247,204 252,219 240,210 228,219 233,204 220,195 236,195" fill="#E8C882" opacity="0.8" transform="scale(0.55) translate(200 130)" />
      {/* Sprig of cinnamon */}
      <line x1="82" y1="228" x2="108" y2="200" stroke="#8B6B5E" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      <line x1="76" y1="221" x2="115" y2="206" stroke="#8B6B5E" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
      {/* Small heart */}
      <path d="M148 118 C148 113 142 110 139 114 C136 118 140 124 148 130 C156 124 160 118 157 114 C154 110 148 113 148 118Z" fill="#D4A5A0" opacity="0.65" />
    </svg>
  );
}

function Bølger({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sunset" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5C5A0" />
          <stop offset="40%" stopColor="#E8956A" />
          <stop offset="70%" stopColor="#D4705A" />
          <stop offset="100%" stopColor="#8B4A52" />
        </linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7AACCB" />
          <stop offset="100%" stopColor="#4A7A98" />
        </linearGradient>
      </defs>
      {/* Sky */}
      <rect width="300" height="300" fill="url(#sunset)" />
      {/* Sun */}
      <circle cx="150" cy="145" r="32" fill="#FFF0A0" opacity="0.92" />
      <circle cx="150" cy="145" r="24" fill="#FFE060" opacity="0.85" />
      {/* Sun reflection on water */}
      <path d="M130 205 Q150 198 170 205 Q160 212 150 210 Q140 212 130 205Z" fill="#FFE090" opacity="0.6" />
      <path d="M118 218 Q150 208 182 218 Q168 226 150 224 Q132 226 118 218Z" fill="#FFD070" opacity="0.45" />
      {/* Sea */}
      <path d="M0 200 Q75 185 150 200 Q225 215 300 200 L300 300 L0 300Z" fill="url(#sea)" opacity="0.9" />
      {/* Waves */}
      <path d="M0 215 Q38 207 75 215 Q113 223 150 215 Q188 207 225 215 Q262 223 300 215" stroke="#A8D0E8" strokeWidth="2.5" fill="none" opacity="0.7" />
      <path d="M0 232 Q50 224 100 232 Q150 240 200 232 Q250 224 300 232" stroke="#8BBDD8" strokeWidth="2" fill="none" opacity="0.5" />
      <path d="M0 248 Q60 241 120 248 Q180 256 240 248 Q270 244 300 248" stroke="#7AACC8" strokeWidth="1.5" fill="none" opacity="0.4" />
      {/* Horizon shimmer */}
      <path d="M0 200 Q75 195 150 200 Q225 205 300 200" stroke="#FFF0C0" strokeWidth="1.5" fill="none" opacity="0.6" />
      {/* Small birds */}
      <path d="M60 95 Q65 90 70 95" stroke="#8B4A52" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M80 80 Q87 74 94 80" stroke="#8B4A52" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.65" />
      <path d="M210 105 Q216 100 222 105" stroke="#8B4A52" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.6" />
      {/* Cloud wisps */}
      <ellipse cx="68" cy="55" rx="30" ry="10" fill="#FFF8E8" opacity="0.35" />
      <ellipse cx="240" cy="45" rx="28" ry="9" fill="#FFF8E8" opacity="0.3" />
    </svg>
  );
}
