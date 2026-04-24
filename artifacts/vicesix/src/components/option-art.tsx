import type { SVGProps } from "react";

const baseProps: SVGProps<SVGSVGElement> = {
  viewBox: "0 0 64 64",
  fill: "none",
  xmlns: "http://www.w3.org/2000/svg",
};

const stroke = "currentColor";

// ----- BODY TYPES (silhouettes with different proportions) -----

export function BodySlim(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="32" cy="14" r="5" stroke={stroke} strokeWidth="2" />
      <path
        d="M28 20 L26 38 L25 56 M36 20 L38 38 L39 56 M28 20 H36 L34 32 H30 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BodyAthletic(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="32" cy="13" r="5" stroke={stroke} strokeWidth="2" />
      <path
        d="M22 22 L26 36 L26 56 M42 22 L38 36 L38 56 M22 22 Q32 18 42 22 L36 34 H28 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BodyAverage(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="32" cy="14" r="5" stroke={stroke} strokeWidth="2" />
      <path
        d="M25 22 L24 38 L25 56 M39 22 L40 38 L39 56 M25 22 H39 L37 34 H27 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BodyBulky(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="32" cy="13" r="5.5" stroke={stroke} strokeWidth="2" />
      <path
        d="M18 24 L22 38 L23 56 M46 24 L42 38 L41 56 M18 24 Q32 18 46 24 L38 36 H26 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BodyHeavy(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="32" cy="14" r="5.5" stroke={stroke} strokeWidth="2" />
      <path
        d="M22 22 L20 40 L22 56 M42 22 L44 40 L42 56 M22 22 H42 Q44 36 38 44 H26 Q20 36 22 22 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ----- OUTFITS (different garment shapes) -----

export function OutfitTrack(props: SVGProps<SVGSVGElement>) {
  // tracksuit jacket with stripes
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M18 16 L24 12 L40 12 L46 16 L44 30 L40 28 L40 50 L24 50 L24 28 L20 30 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M32 12 V50" stroke={stroke} strokeWidth="1.5" strokeDasharray="2 2" />
      <path d="M22 18 V44 M42 18 V44" stroke="#ff2fa6" strokeWidth="1.5" />
    </svg>
  );
}

export function OutfitStreet(props: SVGProps<SVGSVGElement>) {
  // hoodie
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M20 18 Q32 8 44 18 L48 22 L44 32 L42 30 L42 50 L22 50 L22 30 L20 32 L16 22 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M28 14 Q32 18 36 14" stroke={stroke} strokeWidth="2" />
      <circle cx="29" cy="26" r="0.8" fill={stroke} />
      <circle cx="35" cy="26" r="0.8" fill={stroke} />
      <path d="M28 32 H36" stroke={stroke} strokeWidth="1.2" />
    </svg>
  );
}

export function OutfitCasual(props: SVGProps<SVGSVGElement>) {
  // t-shirt
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M18 18 L26 12 Q32 16 38 12 L46 18 L42 26 L40 24 L40 50 L24 50 L24 24 L22 26 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M28 14 Q32 20 36 14" stroke={stroke} strokeWidth="1.5" />
    </svg>
  );
}

export function OutfitSuit(props: SVGProps<SVGSVGElement>) {
  // suit with lapels
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M20 16 L28 12 L36 12 L44 16 L42 50 L22 50 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M28 12 L32 28 L36 12" stroke={stroke} strokeWidth="1.6" />
      <path d="M32 28 L29 50 M32 28 L35 50" stroke={stroke} strokeWidth="1.2" />
      <rect x="36" y="20" width="3" height="2" fill="#ff2fa6" />
    </svg>
  );
}

export function OutfitTactical(props: SVGProps<SVGSVGElement>) {
  // tactical vest
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M20 16 L28 14 L36 14 L44 16 L42 50 L22 50 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M32 14 V50" stroke={stroke} strokeWidth="1.4" />
      <rect x="24" y="22" width="6" height="6" stroke={stroke} strokeWidth="1.2" />
      <rect x="34" y="22" width="6" height="6" stroke={stroke} strokeWidth="1.2" />
      <rect x="24" y="32" width="6" height="6" stroke={stroke} strokeWidth="1.2" />
      <rect x="34" y="32" width="6" height="6" stroke={stroke} strokeWidth="1.2" />
    </svg>
  );
}

// ----- ACCESSORIES (distinct objects) -----

export function AccShades(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M8 26 Q12 22 18 22 L28 22 Q30 22 30 24 Q32 22 34 24 Q34 22 36 22 L46 22 Q52 22 56 26 L52 34 Q48 38 42 38 Q34 38 32 30 Q30 38 22 38 Q16 38 12 34 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
        fill="rgba(255,47,166,0.18)"
      />
    </svg>
  );
}

export function AccChain(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M16 16 Q20 28 26 32 Q32 36 38 32 Q44 28 48 16"
        stroke={stroke}
        strokeWidth="2"
        fill="none"
      />
      <circle cx="20" cy="22" r="2.5" stroke={stroke} strokeWidth="1.4" />
      <circle cx="26" cy="28" r="2.5" stroke={stroke} strokeWidth="1.4" />
      <circle cx="38" cy="28" r="2.5" stroke={stroke} strokeWidth="1.4" />
      <circle cx="44" cy="22" r="2.5" stroke={stroke} strokeWidth="1.4" />
      <path
        d="M32 36 L28 44 L32 50 L36 44 Z"
        stroke={stroke}
        strokeWidth="1.6"
        fill="rgba(255,47,166,0.35)"
      />
    </svg>
  );
}

export function AccHat(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M14 38 Q14 22 32 20 Q50 22 50 38 L50 42 L14 42 Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M10 42 H54 L52 46 H12 Z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      <path
        d="M28 32 Q32 26 36 32 M30 36 Q32 32 34 36"
        stroke="#ff2fa6"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function AccWatch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <rect x="22" y="8" width="20" height="6" stroke={stroke} strokeWidth="1.6" />
      <rect x="22" y="50" width="20" height="6" stroke={stroke} strokeWidth="1.6" />
      <rect
        x="18"
        y="20"
        width="28"
        height="24"
        rx="4"
        stroke={stroke}
        strokeWidth="2"
      />
      <circle cx="32" cy="32" r="6" stroke={stroke} strokeWidth="1.4" />
      <path d="M32 32 V27 M32 32 L36 32" stroke="#ff2fa6" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function AccBackpack(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M22 18 Q22 12 28 12 L36 12 Q42 12 42 18"
        stroke={stroke}
        strokeWidth="2"
        fill="none"
      />
      <rect
        x="16"
        y="18"
        width="32"
        height="36"
        rx="5"
        stroke={stroke}
        strokeWidth="2"
      />
      <rect x="22" y="28" width="20" height="10" stroke={stroke} strokeWidth="1.4" />
      <path d="M22 33 H42" stroke="#ff2fa6" strokeWidth="1.4" />
      <rect x="26" y="44" width="12" height="3" stroke={stroke} strokeWidth="1.2" />
    </svg>
  );
}
