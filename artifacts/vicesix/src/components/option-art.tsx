import type { SVGProps } from "react";

const baseProps: SVGProps<SVGSVGElement> = {
  viewBox: "0 0 64 64",
  fill: "none",
  xmlns: "http://www.w3.org/2000/svg",
};

const STROKE = "currentColor";

/* =====================================================================
   SKELETON ANCHORS
   Every figure shares the 64x64 viewBox. Anchors describe where the
   shoulders, hips, neck, head and wrist live for each body type.
===================================================================== */

export type BodyAnchors = {
  headCx: number;
  headCy: number;
  headR: number;
  neckY: number;
  shoulderL: number;
  shoulderR: number;
  shoulderY: number;
  hipL: number;
  hipR: number;
  hipY: number;
  legL: number; // outer leg x-line top (from hip)
  legR: number;
  feetY: number;
  wristX: number; // right wrist (for watch)
  wristY: number;
};

export const BODY_ANCHORS: Record<string, BodyAnchors> = {
  b1: { headCx: 32, headCy: 14, headR: 4.5, neckY: 19, shoulderL: 27, shoulderR: 37, shoulderY: 21, hipL: 28,  hipR: 36, hipY: 40, legL: 29, legR: 35, feetY: 56, wristX: 39, wristY: 38 },
  b2: { headCx: 32, headCy: 13, headR: 5,   neckY: 19, shoulderL: 23, shoulderR: 41, shoulderY: 22, hipL: 27,  hipR: 37, hipY: 40, legL: 28, legR: 36, feetY: 56, wristX: 42, wristY: 38 },
  b3: { headCx: 32, headCy: 14, headR: 5,   neckY: 20, shoulderL: 25, shoulderR: 39, shoulderY: 22, hipL: 26,  hipR: 38, hipY: 41, legL: 28, legR: 36, feetY: 56, wristX: 41, wristY: 39 },
  b4: { headCx: 32, headCy: 13, headR: 5.5, neckY: 19, shoulderL: 19, shoulderR: 45, shoulderY: 23, hipL: 24,  hipR: 40, hipY: 42, legL: 26, legR: 38, feetY: 56, wristX: 46, wristY: 40 },
  b5: { headCx: 32, headCy: 14, headR: 5.5, neckY: 20, shoulderL: 23, shoulderR: 41, shoulderY: 22, hipL: 21,  hipR: 43, hipY: 42, legL: 25, legR: 39, feetY: 56, wristX: 43, wristY: 40 },
};

/* =====================================================================
   COMPOSABLE BODY GROUPS (for the stage SVG)
===================================================================== */

function HeadCircle({ a }: { a: BodyAnchors }) {
  return <circle cx={a.headCx} cy={a.headCy} r={a.headR} stroke={STROKE} strokeWidth="2" />;
}

function bodyPathD(a: BodyAnchors): string {
  // Torso outline + simple legs derived from anchors
  return [
    `M${a.shoulderL} ${a.shoulderY}`,
    `Q${a.headCx} ${a.shoulderY - 2} ${a.shoulderR} ${a.shoulderY}`,
    `L${a.hipR} ${a.hipY}`,
    `L${a.hipL} ${a.hipY}`,
    `Z`,
  ].join(" ");
}

function legsPathD(a: BodyAnchors): string {
  return [
    `M${a.hipL + 1} ${a.hipY} L${a.legL} ${a.feetY}`,
    `M${a.hipR - 1} ${a.hipY} L${a.legR} ${a.feetY}`,
  ].join(" ");
}

function armsPathD(a: BodyAnchors): string {
  return [
    `M${a.shoulderL} ${a.shoulderY} L${64 - a.wristX} ${a.wristY}`,
    `M${a.shoulderR} ${a.shoulderY} L${a.wristX} ${a.wristY}`,
  ].join(" ");
}

export function BodyGroup({ id }: { id: string }) {
  const a = BODY_ANCHORS[id] ?? BODY_ANCHORS.b3;
  return (
    <g stroke={STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <HeadCircle a={a} />
      <path d={bodyPathD(a)} />
      <path d={armsPathD(a)} />
      <path d={legsPathD(a)} />
    </g>
  );
}

/* =====================================================================
   OUTFIT GROUPS (skeleton-aware)
===================================================================== */

export function OutfitGroup({ id, accent, bodyId }: { id: string; accent: string; bodyId: string }) {
  const a = BODY_ANCHORS[bodyId] ?? BODY_ANCHORS.b3;
  switch (id) {
    case "o1": return <TrackOutfit a={a} accent={accent} />;
    case "o2": return <StreetOutfit a={a} accent={accent} />;
    case "o3": return <CasualOutfit a={a} accent={accent} />;
    case "o4": return <SuitOutfit a={a} accent={accent} />;
    case "o5": return <TacticalOutfit a={a} accent={accent} />;
    default: return null;
  }
}

function TrackOutfit({ a, accent }: { a: BodyAnchors; accent: string }) {
  // Tracksuit jacket: torso outline + center zipper + side stripes on arms
  const sLY = a.shoulderY;
  const tD = `M${a.shoulderL} ${sLY} L${a.hipL} ${a.hipY} L${a.hipR} ${a.hipY} L${a.shoulderR} ${sLY} Z`;
  return (
    <g>
      <path d={tD} fill={`${accent}55`} stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
      {/* zipper */}
      <line x1={a.headCx} y1={sLY + 1} x2={a.headCx} y2={a.hipY - 1} stroke="#fff" strokeWidth="0.6" strokeDasharray="1.2 1.2" />
      {/* stripes on arms */}
      <line x1={a.shoulderL} y1={sLY} x2={64 - a.wristX} y2={a.wristY} stroke={accent} strokeWidth="1.2" />
      <line x1={a.shoulderR} y1={sLY} x2={a.wristX}      y2={a.wristY} stroke={accent} strokeWidth="1.2" />
      {/* track pant stripes */}
      <line x1={a.hipL + 2} y1={a.hipY} x2={a.legL + 1} y2={a.feetY - 1} stroke={accent} strokeWidth="1" />
      <line x1={a.hipR - 2} y1={a.hipY} x2={a.legR - 1} y2={a.feetY - 1} stroke={accent} strokeWidth="1" />
    </g>
  );
}

function StreetOutfit({ a, accent }: { a: BodyAnchors; accent: string }) {
  // Hoodie with hood arc above shoulders
  const sLY = a.shoulderY;
  const torso = `M${a.shoulderL - 1} ${sLY} L${a.hipL - 1} ${a.hipY} L${a.hipR + 1} ${a.hipY} L${a.shoulderR + 1} ${sLY} Z`;
  return (
    <g>
      {/* hood */}
      <path
        d={`M${a.shoulderL - 1} ${sLY} Q${a.headCx} ${a.headCy - a.headR - 1} ${a.shoulderR + 1} ${sLY}`}
        fill={`${accent}40`}
        stroke={accent}
        strokeWidth="1.6"
      />
      <path d={torso} fill={`${accent}55`} stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
      {/* drawstrings */}
      <line x1={a.headCx - 1.2} y1={sLY + 1} x2={a.headCx - 1.2} y2={sLY + 7} stroke="#fff" strokeWidth="0.7" />
      <line x1={a.headCx + 1.2} y1={sLY + 1} x2={a.headCx + 1.2} y2={sLY + 7} stroke="#fff" strokeWidth="0.7" />
      {/* kangaroo pocket */}
      <path d={`M${a.headCx - 5} ${a.hipY - 6} L${a.headCx + 5} ${a.hipY - 6}`} stroke="#fff" strokeWidth="0.8" />
    </g>
  );
}

function CasualOutfit({ a, accent }: { a: BodyAnchors; accent: string }) {
  // Short-sleeve t-shirt (only covers torso, sleeves stop midway down arm)
  const sLY = a.shoulderY;
  const sleeveLen = 0.45; // fraction of arm length
  const armLeftEndX = a.shoulderL + (64 - a.wristX - a.shoulderL) * sleeveLen;
  const armLeftEndY = sLY + (a.wristY - sLY) * sleeveLen;
  const armRightEndX = a.shoulderR + (a.wristX - a.shoulderR) * sleeveLen;
  const armRightEndY = sLY + (a.wristY - sLY) * sleeveLen;

  const dShirt = [
    `M${armLeftEndX} ${armLeftEndY}`,
    `L${a.shoulderL + 1} ${sLY + 2}`,
    `L${a.hipL} ${a.hipY}`,
    `L${a.hipR} ${a.hipY}`,
    `L${a.shoulderR - 1} ${sLY + 2}`,
    `L${armRightEndX} ${armRightEndY}`,
    `L${armRightEndX - 1.5} ${armRightEndY + 1.5}`,
    `L${a.shoulderR - 2} ${sLY + 4}`,
    `L${a.shoulderL + 2} ${sLY + 4}`,
    `L${armLeftEndX + 1.5} ${armLeftEndY + 1.5}`,
    `Z`,
  ].join(" ");

  return (
    <g>
      <path d={dShirt} fill="#f3f3f3" stroke="#cfcfcf" strokeWidth="1.2" strokeLinejoin="round" />
      {/* collar */}
      <path d={`M${a.headCx - 2} ${sLY + 1} Q${a.headCx} ${sLY + 4} ${a.headCx + 2} ${sLY + 1}`} stroke="#a0a0a0" strokeWidth="1" fill="none" />
    </g>
  );
}

function SuitOutfit({ a, accent }: { a: BodyAnchors; accent: string }) {
  const sLY = a.shoulderY;
  const torso = `M${a.shoulderL} ${sLY} L${a.hipL - 0.5} ${a.hipY} L${a.hipR + 0.5} ${a.hipY} L${a.shoulderR} ${sLY} Z`;
  return (
    <g>
      <path d={torso} fill="#1a1a22" stroke="#3a3a48" strokeWidth="1.4" strokeLinejoin="round" />
      {/* lapels */}
      <path
        d={`M${a.shoulderL + 1} ${sLY + 1} L${a.headCx} ${a.hipY - 8} L${a.shoulderR - 1} ${sLY + 1}`}
        stroke="#5a5a6a"
        strokeWidth="1.2"
        fill="#222230"
      />
      {/* shirt + tie strip */}
      <path d={`M${a.headCx - 1.4} ${a.hipY - 8} L${a.headCx - 1.4} ${a.hipY - 1} L${a.headCx + 1.4} ${a.hipY - 1} L${a.headCx + 1.4} ${a.hipY - 8} Z`} fill="#fff" />
      <path d={`M${a.headCx - 0.9} ${a.hipY - 8} L${a.headCx - 0.9} ${a.hipY - 1} L${a.headCx + 0.9} ${a.hipY - 1} L${a.headCx + 0.9} ${a.hipY - 8} Z`} fill={accent} />
      {/* pocket square */}
      <rect x={a.shoulderR - 5} y={a.shoulderY + 5} width="2.4" height="1.4" fill={accent} />
    </g>
  );
}

function TacticalOutfit({ a, accent }: { a: BodyAnchors; accent: string }) {
  const sLY = a.shoulderY;
  const torso = `M${a.shoulderL} ${sLY} L${a.hipL} ${a.hipY} L${a.hipR} ${a.hipY} L${a.shoulderR} ${sLY} Z`;
  return (
    <g>
      <path d={torso} fill="#1d1d22" stroke="#444450" strokeWidth="1.4" strokeLinejoin="round" />
      {/* center seam */}
      <line x1={a.headCx} y1={sLY} x2={a.headCx} y2={a.hipY} stroke="#666672" strokeWidth="0.8" />
      {/* pouches */}
      <rect x={a.headCx - 6} y={sLY + 3} width="5" height="4.5" stroke="#777" strokeWidth="0.8" fill="#28282f" />
      <rect x={a.headCx + 1} y={sLY + 3} width="5" height="4.5" stroke="#777" strokeWidth="0.8" fill="#28282f" />
      <rect x={a.headCx - 6} y={sLY + 9} width="5" height="4.5" stroke="#777" strokeWidth="0.8" fill="#28282f" />
      <rect x={a.headCx + 1} y={sLY + 9} width="5" height="4.5" stroke="#777" strokeWidth="0.8" fill="#28282f" />
      {/* shoulder straps */}
      <line x1={a.shoulderL + 2} y1={sLY + 1} x2={a.headCx - 3} y2={sLY + 4} stroke="#777" strokeWidth="0.8" />
      <line x1={a.shoulderR - 2} y1={sLY + 1} x2={a.headCx + 3} y2={sLY + 4} stroke="#777" strokeWidth="0.8" />
    </g>
  );
}

/* =====================================================================
   ACCESSORY GROUPS (anchored to skeleton)
===================================================================== */

export function AccessoryGroup({ id, accent, bodyId }: { id: string; accent: string; bodyId: string }) {
  const a = BODY_ANCHORS[bodyId] ?? BODY_ANCHORS.b3;
  switch (id) {
    case "a1": return <ShadesAcc a={a} accent={accent} />;
    case "a2": return <ChainAcc a={a} accent={accent} />;
    case "a3": return <HatAcc a={a} accent={accent} />;
    case "a4": return <WatchAcc a={a} accent={accent} />;
    case "a5": return <BackpackAcc a={a} accent={accent} />;
    default: return null;
  }
}

function ShadesAcc({ a, accent }: { a: BodyAnchors; accent: string }) {
  const y = a.headCy + 0.4;
  const cx = a.headCx;
  return (
    <g stroke="#0b0d12" strokeWidth="0.6">
      <ellipse cx={cx - 1.6} cy={y} rx="1.7" ry="1.1" fill={accent} />
      <ellipse cx={cx + 1.6} cy={y} rx="1.7" ry="1.1" fill={accent} />
      <line x1={cx - 0.4} y1={y - 0.2} x2={cx + 0.4} y2={y - 0.2} />
    </g>
  );
}

function ChainAcc({ a, accent }: { a: BodyAnchors; accent: string }) {
  const cx = a.headCx;
  return (
    <g stroke="#f2b23a" strokeWidth="0.7" fill="none">
      <path d={`M${a.shoulderL + 4} ${a.shoulderY + 1} Q${cx} ${a.neckY + 5} ${a.shoulderR - 4} ${a.shoulderY + 1}`} />
      <path
        d={`M${cx - 1.2} ${a.neckY + 5.4} L${cx} ${a.neckY + 7.4} L${cx + 1.2} ${a.neckY + 5.4} Z`}
        fill={accent}
        stroke="#f2b23a"
        strokeWidth="0.5"
      />
    </g>
  );
}

function HatAcc({ a, accent }: { a: BodyAnchors; accent: string }) {
  const cx = a.headCx;
  const cy = a.headCy;
  const r = a.headR;
  return (
    <g stroke="#0b0d12" strokeWidth="0.5">
      {/* crown */}
      <path
        d={`M${cx - r} ${cy - 0.5} Q${cx - r - 0.5} ${cy - r - 1.5} ${cx} ${cy - r - 2} Q${cx + r + 0.5} ${cy - r - 1.5} ${cx + r} ${cy - 0.5} Z`}
        fill="#1a1a22"
      />
      {/* brim */}
      <path
        d={`M${cx - r - 1.5} ${cy - 0.5} Q${cx - 1} ${cy + 0.6} ${cx + r + 3} ${cy - 0.4}`}
        fill="#1a1a22"
        stroke="#0b0d12"
        strokeWidth="0.5"
      />
      {/* logo */}
      <circle cx={cx} cy={cy - r} r="0.7" fill={accent} />
    </g>
  );
}

function WatchAcc({ a, accent }: { a: BodyAnchors; accent: string }) {
  // Anchor at the right wrist (a.wristX, a.wristY)
  const x = a.wristX;
  const y = a.wristY;
  return (
    <g stroke="#0b0d12" strokeWidth="0.4">
      <rect x={x - 1.6} y={y - 1.6} width="3.2" height="3.2" rx="0.6" fill="#f2b23a" />
      <circle cx={x} cy={y} r="0.9" fill="#1a1a22" />
      <line x1={x} y1={y} x2={x} y2={y - 0.7} stroke={accent} strokeWidth="0.4" />
    </g>
  );
}

function BackpackAcc({ a, accent }: { a: BodyAnchors; accent: string }) {
  // Sits behind torso (drawn first via z-order in stage)
  const w = (a.shoulderR - a.shoulderL) * 0.7;
  const x = a.headCx - w / 2;
  const y = a.shoulderY + 1;
  const h = a.hipY - a.shoulderY - 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="1.2" fill="#1a1a22" stroke="#3a3a48" strokeWidth="0.8" />
      <rect x={x + 1} y={y + 2} width={w - 2} height={h - 6} stroke="#3a3a48" strokeWidth="0.5" fill="none" />
      <line x1={x + 1} y1={y + h / 2} x2={x + w - 1} y2={y + h / 2} stroke={accent} strokeWidth="0.6" />
      {/* straps over shoulders */}
      <line x1={a.shoulderL + 2} y1={a.shoulderY} x2={x + 1} y2={y + 2} stroke="#3a3a48" strokeWidth="0.6" />
      <line x1={a.shoulderR - 2} y1={a.shoulderY} x2={x + w - 1} y2={y + 2} stroke="#3a3a48" strokeWidth="0.6" />
    </g>
  );
}

/* =====================================================================
   STANDALONE TILE THUMBNAILS (used in the left panel)
===================================================================== */

function TileWrap({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseProps} {...props}>
      {children}
    </svg>
  );
}

// Body tiles use the composable BodyGroup
export function BodySlim(p: SVGProps<SVGSVGElement>) { return <TileWrap {...p}><BodyGroup id="b1" /></TileWrap>; }
export function BodyAthletic(p: SVGProps<SVGSVGElement>) { return <TileWrap {...p}><BodyGroup id="b2" /></TileWrap>; }
export function BodyAverage(p: SVGProps<SVGSVGElement>) { return <TileWrap {...p}><BodyGroup id="b3" /></TileWrap>; }
export function BodyBulky(p: SVGProps<SVGSVGElement>) { return <TileWrap {...p}><BodyGroup id="b4" /></TileWrap>; }
export function BodyHeavy(p: SVGProps<SVGSVGElement>) { return <TileWrap {...p}><BodyGroup id="b5" /></TileWrap>; }

// Outfit tiles: zoom into the torso area so the garment fills the tile
function OutfitTile({ id, ...p }: { id: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="17 18 30 26" fill="none" xmlns="http://www.w3.org/2000/svg" {...p}>
      <OutfitGroup id={id} bodyId="b3" accent="#ff3b8a" />
    </svg>
  );
}
export function OutfitTrack(p: SVGProps<SVGSVGElement>) { return <OutfitTile id="o1" {...p} />; }
export function OutfitStreet(p: SVGProps<SVGSVGElement>) { return <OutfitTile id="o2" {...p} />; }
export function OutfitCasual(p: SVGProps<SVGSVGElement>) { return <OutfitTile id="o3" {...p} />; }
export function OutfitSuit(p: SVGProps<SVGSVGElement>) { return <OutfitTile id="o4" {...p} />; }
export function OutfitTactical(p: SVGProps<SVGSVGElement>) { return <OutfitTile id="o5" {...p} />; }

// Standalone accessory thumbnails — full tile size
export function AccShades(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" {...p}>
      <g stroke="#0b0d12" strokeWidth="1.4">
        <ellipse cx="22" cy="32" rx="11" ry="8" fill="#ff3b8a" />
        <ellipse cx="42" cy="32" rx="11" ry="8" fill="#ff3b8a" />
        <line x1="31" y1="30" x2="33" y2="30" />
      </g>
    </svg>
  );
}

export function AccChain(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" {...p}>
      <path d="M14 18 Q32 44 50 18" stroke="#f2b23a" strokeWidth="2.4" fill="none" />
      <path d="M27 38 L32 48 L37 38 Z" fill="#ff3b8a" stroke="#f2b23a" strokeWidth="1.2" />
    </svg>
  );
}

export function AccHat(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" {...p}>
      <path d="M18 36 Q15 22 32 18 Q49 22 46 36 Z" fill="#1a1a22" stroke="#fff" strokeWidth="1.4" />
      <path d="M12 38 Q32 46 56 38 Q56 42 32 44 Q12 42 12 38 Z" fill="#1a1a22" stroke="#fff" strokeWidth="1.4" />
      <circle cx="32" cy="28" r="2.2" fill="#ff3b8a" />
    </svg>
  );
}

export function AccWatch(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" {...p}>
      <rect x="22" y="10" width="20" height="6" rx="1.5" fill="#1a1a22" stroke="#fff" strokeWidth="1" />
      <rect x="22" y="48" width="20" height="6" rx="1.5" fill="#1a1a22" stroke="#fff" strokeWidth="1" />
      <rect x="18" y="20" width="28" height="24" rx="4" fill="#f2b23a" stroke="#fff" strokeWidth="1.4" />
      <circle cx="32" cy="32" r="6" fill="#1a1a22" />
      <line x1="32" y1="32" x2="32" y2="27" stroke="#ff3b8a" strokeWidth="1.4" />
      <line x1="32" y1="32" x2="36" y2="32" stroke="#ff3b8a" strokeWidth="1.4" />
    </svg>
  );
}

export function AccBackpack(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" {...p}>
      <path d="M22 14 Q22 8 28 8 H36 Q42 8 42 14" stroke="#fff" strokeWidth="1.4" fill="none" />
      <rect x="16" y="14" width="32" height="40" rx="4" fill="#1a1a22" stroke="#fff" strokeWidth="1.4" />
      <rect x="20" y="20" width="24" height="20" stroke="#fff" strokeWidth="1" fill="none" />
      <line x1="20" y1="30" x2="44" y2="30" stroke="#ff3b8a" strokeWidth="1.8" />
    </svg>
  );
}
