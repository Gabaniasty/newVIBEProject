import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  ContactShadows,
  Environment,
} from "@react-three/drei";
import * as THREE from "three";

function detectWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

/* ---------- Body proportions ---------- */
type BodySpec = {
  shoulder: number; // half-width of shoulders
  chest: number;    // torso radius
  waist: number;    // bottom of torso radius
  hip: number;      // hip half-width
  belly: number;    // extra forward bulge
  height: number;   // overall scale modifier
};

const BODY_SPECS: Record<string, BodySpec> = {
  b1: { shoulder: 0.55, chest: 0.42, waist: 0.34, hip: 0.42, belly: 0.0,  height: 1.02 },
  b2: { shoulder: 0.72, chest: 0.50, waist: 0.36, hip: 0.46, belly: 0.0,  height: 1.0  },
  b3: { shoulder: 0.62, chest: 0.46, waist: 0.42, hip: 0.50, belly: 0.05, height: 1.0  },
  b4: { shoulder: 0.85, chest: 0.58, waist: 0.50, hip: 0.58, belly: 0.08, height: 0.98 },
  b5: { shoulder: 0.78, chest: 0.62, waist: 0.62, hip: 0.66, belly: 0.18, height: 0.96 },
};

/* ---------- Outfit definitions ---------- */
type OutfitSpec = {
  jacket: string;    // base hex
  jacketRoughness: number;
  pants: string;
  shirt: string;     // exposed shirt color
  hasHood: boolean;
  hasLapels: boolean;
  hasPouches: boolean;
  showStripes: boolean;
};

const OUTFIT_SPECS: Record<string, OutfitSpec> = {
  o1: { jacket: "#15151c", jacketRoughness: 0.45, pants: "#15151c", shirt: "#f5f5f5", hasHood: false, hasLapels: false, hasPouches: false, showStripes: true  },
  o2: { jacket: "#22222b", jacketRoughness: 0.85, pants: "#1a1a22", shirt: "#dcdcdc", hasHood: true,  hasLapels: false, hasPouches: false, showStripes: false },
  o3: { jacket: "#f0f0f0", jacketRoughness: 0.9,  pants: "#2a2a32", shirt: "#f0f0f0", hasHood: false, hasLapels: false, hasPouches: false, showStripes: false },
  o4: { jacket: "#0e0e14", jacketRoughness: 0.3,  pants: "#0e0e14", shirt: "#ffffff", hasHood: false, hasLapels: true,  hasPouches: false, showStripes: false },
  o5: { jacket: "#262630", jacketRoughness: 0.7,  pants: "#262630", shirt: "#1a1a20", hasHood: false, hasLapels: false, hasPouches: true,  showStripes: false },
};

/* ===================================================================== */

function Character({
  bodyId,
  outfitId,
  accessoryId,
  accent,
}: {
  bodyId: string;
  outfitId: string;
  accessoryId: string;
  accent: string;
}) {
  const group = useRef<THREE.Group>(null!);
  const body = BODY_SPECS[bodyId] ?? BODY_SPECS.b3;
  const outfit = OUTFIT_SPECS[outfitId] ?? OUTFIT_SPECS.o1;

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.35;
  });

  const skin = "#c79a7a";
  const accentColor = useMemo(() => new THREE.Color(accent), [accent]);

  // Y positions (character standing on y=0 base)
  const feetY = 0.05;
  const shinH = 0.7;
  const thighH = 0.7;
  const torsoH = 1.05 * body.height;
  const headR = 0.30;

  const kneeY = feetY + shinH;
  const hipY = kneeY + thighH;
  const torsoCenterY = hipY + torsoH / 2;
  const shoulderY = hipY + torsoH;
  const neckY = shoulderY + 0.08;
  const headY = neckY + headR + 0.05;

  const armUpperLen = 0.55;
  const armLowerLen = 0.55;

  return (
    <group ref={group} position={[0, -1.2, 0]}>
      {/* Legs (pants) */}
      <Limb x={-0.18} yTop={hipY} length={thighH} radius={body.hip * 0.32} color={outfit.pants} accent={accent} stripe={outfit.showStripes} />
      <Limb x={ 0.18} yTop={hipY} length={thighH} radius={body.hip * 0.32} color={outfit.pants} accent={accent} stripe={outfit.showStripes} />
      <Limb x={-0.18} yTop={kneeY} length={shinH} radius={body.hip * 0.28} color={outfit.pants} accent={accent} stripe={outfit.showStripes} />
      <Limb x={ 0.18} yTop={kneeY} length={shinH} radius={body.hip * 0.28} color={outfit.pants} accent={accent} stripe={outfit.showStripes} />

      {/* Sneakers */}
      <mesh position={[-0.18, feetY - 0.02, 0.08]} castShadow>
        <boxGeometry args={[0.22, 0.12, 0.36]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.6} />
      </mesh>
      <mesh position={[0.18, feetY - 0.02, 0.08]} castShadow>
        <boxGeometry args={[0.22, 0.12, 0.36]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.6} />
      </mesh>

      {/* Shirt (visible at neck/under jacket) */}
      <mesh position={[0, torsoCenterY + 0.05, body.belly + 0.02]} castShadow>
        <capsuleGeometry args={[body.chest * 0.85, torsoH * 0.6, 8, 14]} />
        <meshStandardMaterial color={outfit.shirt} roughness={0.85} />
      </mesh>

      {/* Jacket / torso */}
      <Torso
        spec={body}
        outfit={outfit}
        centerY={torsoCenterY}
        height={torsoH}
        accent={accent}
      />

      {/* Arms */}
      <Arm
        side="left"
        shoulderX={-body.shoulder}
        shoulderY={shoulderY}
        upperLen={armUpperLen}
        lowerLen={armLowerLen}
        color={outfit.jacket}
        cuffColor={outfit.shirt}
        accent={accent}
        stripe={outfit.showStripes}
        skin={skin}
      />
      <Arm
        side="right"
        shoulderX={body.shoulder}
        shoulderY={shoulderY}
        upperLen={armUpperLen}
        lowerLen={armLowerLen}
        color={outfit.jacket}
        cuffColor={outfit.shirt}
        accent={accent}
        stripe={outfit.showStripes}
        skin={skin}
      />

      {/* Hood */}
      {outfit.hasHood && (
        <mesh position={[0, neckY + 0.05, -0.05]} castShadow>
          <sphereGeometry args={[0.42, 18, 18, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
          <meshStandardMaterial color={outfit.jacket} roughness={outfit.jacketRoughness} />
        </mesh>
      )}

      {/* Neck */}
      <mesh position={[0, neckY, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.15, 0.18, 14]} />
        <meshStandardMaterial color={skin} roughness={0.7} />
      </mesh>

      {/* Head */}
      <mesh position={[0, headY, 0]} castShadow>
        <sphereGeometry args={[headR, 24, 24]} />
        <meshStandardMaterial color={skin} roughness={0.65} />
      </mesh>

      {/* Hair (clustered spheres on top, dreadlock-vibe) */}
      <Hair y={headY + headR * 0.6} radius={headR} accent={accent} />

      {/* Accessories */}
      <Accessory
        id={accessoryId}
        accent={accent}
        accentColor={accentColor}
        headY={headY}
        headR={headR}
        neckY={neckY}
        shoulderY={shoulderY}
        torsoCenterY={torsoCenterY}
        torsoH={torsoH}
        body={body}
        wristR={
          // approximate right-wrist position
          body.shoulder + (armUpperLen + armLowerLen) * 0.18
        }
        wristY={shoulderY - (armUpperLen + armLowerLen) * 0.85}
      />
    </group>
  );
}

/* ---------- Torso ---------- */
function Torso({
  spec,
  outfit,
  centerY,
  height,
  accent,
}: {
  spec: BodySpec;
  outfit: OutfitSpec;
  centerY: number;
  height: number;
  accent: string;
}) {
  return (
    <group>
      {/* Main torso shape */}
      <mesh position={[0, centerY, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[spec.chest, height * 0.65, 10, 18]} />
        <meshStandardMaterial color={outfit.jacket} roughness={outfit.jacketRoughness} metalness={0.15} />
      </mesh>

      {/* Belly bulge */}
      {spec.belly > 0.01 && (
        <mesh position={[0, centerY - height * 0.1, spec.belly + 0.05]}>
          <sphereGeometry args={[spec.waist + spec.belly, 18, 18]} />
          <meshStandardMaterial color={outfit.jacket} roughness={outfit.jacketRoughness} />
        </mesh>
      )}

      {/* Track stripes (Vice signature) */}
      {outfit.showStripes && (
        <>
          <mesh position={[-spec.shoulder * 0.95, centerY, 0.02]}>
            <boxGeometry args={[0.04, height * 0.7, 0.02]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[spec.shoulder * 0.95, centerY, 0.02]}>
            <boxGeometry args={[0.04, height * 0.7, 0.02]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} />
          </mesh>
          {/* Center zipper accent */}
          <mesh position={[0, centerY, spec.chest * 0.95]}>
            <boxGeometry args={[0.025, height * 0.7, 0.01]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
          </mesh>
          {/* Vice palm tree on chest */}
          <mesh position={[0.15, centerY + 0.1, spec.chest * 0.95]}>
            <circleGeometry args={[0.1, 16]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4} transparent opacity={0.85} />
          </mesh>
        </>
      )}

      {/* Suit lapels */}
      {outfit.hasLapels && (
        <>
          <mesh position={[-0.13, centerY + 0.25, spec.chest * 0.96]} rotation={[0, 0, 0.1]}>
            <boxGeometry args={[0.16, 0.6, 0.02]} />
            <meshStandardMaterial color="#1f1f28" roughness={0.4} />
          </mesh>
          <mesh position={[0.13, centerY + 0.25, spec.chest * 0.96]} rotation={[0, 0, -0.1]}>
            <boxGeometry args={[0.16, 0.6, 0.02]} />
            <meshStandardMaterial color="#1f1f28" roughness={0.4} />
          </mesh>
          {/* Tie strip */}
          <mesh position={[0, centerY - 0.05, spec.chest * 0.97]}>
            <boxGeometry args={[0.08, 0.55, 0.012]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4} />
          </mesh>
          {/* Pocket square */}
          <mesh position={[-0.22, centerY + 0.15, spec.chest * 0.97]}>
            <boxGeometry args={[0.06, 0.06, 0.01]} />
            <meshStandardMaterial color={accent} />
          </mesh>
        </>
      )}

      {/* Tactical pouches */}
      {outfit.hasPouches && (
        <>
          {[
            [-0.12, 0.18],
            [ 0.12, 0.18],
            [-0.12, -0.05],
            [ 0.12, -0.05],
          ].map(([x, dy], i) => (
            <mesh key={i} position={[x, centerY + dy, spec.chest * 0.95]}>
              <boxGeometry args={[0.16, 0.18, 0.06]} />
              <meshStandardMaterial color="#1c1c22" roughness={0.85} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

/* ---------- Limb (single capsule) ---------- */
function Limb({
  x,
  yTop,
  length,
  radius,
  color,
  accent,
  stripe,
}: {
  x: number;
  yTop: number;
  length: number;
  radius: number;
  color: string;
  accent: string;
  stripe: boolean;
}) {
  return (
    <group position={[x, yTop - length / 2, 0]}>
      <mesh castShadow>
        <capsuleGeometry args={[radius, length * 0.85, 8, 12]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {stripe && (
        <mesh position={[x > 0 ? radius * 0.95 : -radius * 0.95, 0, 0]}>
          <boxGeometry args={[0.025, length * 0.85, 0.02]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} />
        </mesh>
      )}
    </group>
  );
}

/* ---------- Arm ---------- */
function Arm({
  side,
  shoulderX,
  shoulderY,
  upperLen,
  lowerLen,
  color,
  cuffColor,
  accent,
  stripe,
  skin,
}: {
  side: "left" | "right";
  shoulderX: number;
  shoulderY: number;
  upperLen: number;
  lowerLen: number;
  color: string;
  cuffColor: string;
  accent: string;
  stripe: boolean;
  skin: string;
}) {
  const sign = side === "right" ? 1 : -1;
  const upperX = shoulderX + sign * 0.05;
  const upperYCenter = shoulderY - upperLen / 2;
  const elbowY = shoulderY - upperLen;
  const lowerYCenter = elbowY - lowerLen / 2;
  const handY = elbowY - lowerLen - 0.05;

  return (
    <group>
      {/* upper arm (sleeve) */}
      <mesh position={[upperX, upperYCenter, 0]} rotation={[0, 0, sign * 0.08]} castShadow>
        <capsuleGeometry args={[0.13, upperLen, 8, 12]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {stripe && (
        <mesh position={[upperX + sign * 0.13, upperYCenter, 0]}>
          <boxGeometry args={[0.025, upperLen * 0.9, 0.02]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} />
        </mesh>
      )}
      {/* lower arm */}
      <mesh position={[upperX + sign * 0.04, lowerYCenter, 0.02]} rotation={[0.05, 0, sign * 0.06]} castShadow>
        <capsuleGeometry args={[0.115, lowerLen, 8, 12]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {/* cuff */}
      <mesh position={[upperX + sign * 0.05, handY + 0.05, 0.02]}>
        <cylinderGeometry args={[0.115, 0.115, 0.05, 14]} />
        <meshStandardMaterial color={cuffColor} roughness={0.8} />
      </mesh>
      {/* hand */}
      <mesh position={[upperX + sign * 0.05, handY, 0.02]} castShadow>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial color={skin} roughness={0.7} />
      </mesh>
    </group>
  );
}

/* ---------- Hair ---------- */
function Hair({ y, radius, accent }: { y: number; radius: number; accent: string }) {
  const points = useMemo(() => {
    const arr: { p: [number, number, number]; r: number }[] = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const angle = t * Math.PI * 2;
      const lift = Math.sin(t * Math.PI * 3) * 0.05;
      arr.push({
        p: [
          Math.cos(angle) * radius * 0.75,
          lift,
          Math.sin(angle) * radius * 0.75 - 0.04,
        ],
        r: 0.07 + Math.random() * 0.02,
      });
    }
    arr.push({ p: [0, 0.04, -0.05], r: 0.13 });
    arr.push({ p: [-0.08, 0.07, -0.03], r: 0.1 });
    arr.push({ p: [0.08, 0.07, -0.03], r: 0.1 });
    return arr;
  }, [radius]);

  return (
    <group position={[0, y, 0]}>
      {points.map((s, i) => (
        <mesh key={i} position={s.p} castShadow>
          <sphereGeometry args={[s.r, 10, 10]} />
          <meshStandardMaterial color="#2a1818" roughness={0.95} />
        </mesh>
      ))}
      {/* Subtle accent tips */}
      <mesh position={[0, 0.1, -0.05]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

/* ---------- Accessory ---------- */
function Accessory({
  id,
  accent,
  accentColor,
  headY,
  headR,
  neckY,
  shoulderY,
  torsoCenterY,
  torsoH,
  body,
  wristR,
  wristY,
}: {
  id: string;
  accent: string;
  accentColor: THREE.Color;
  headY: number;
  headR: number;
  neckY: number;
  shoulderY: number;
  torsoCenterY: number;
  torsoH: number;
  body: BodySpec;
  wristR: number;
  wristY: number;
}) {
  switch (id) {
    case "a1":
      // Shades
      return (
        <group position={[0, headY + 0.02, headR * 0.85]}>
          <mesh position={[-0.11, 0, 0]}>
            <boxGeometry args={[0.17, 0.08, 0.04]} />
            <meshStandardMaterial color="#0a0a0f" metalness={0.6} roughness={0.2} emissive={accentColor} emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0.11, 0, 0]}>
            <boxGeometry args={[0.17, 0.08, 0.04]} />
            <meshStandardMaterial color="#0a0a0f" metalness={0.6} roughness={0.2} emissive={accentColor} emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0, 0.005, 0.005]}>
            <boxGeometry args={[0.06, 0.012, 0.04]} />
            <meshStandardMaterial color="#0a0a0f" />
          </mesh>
        </group>
      );
    case "a2":
      // Chain with pendant
      return (
        <group position={[0, neckY - 0.05, body.chest * 0.9]}>
          <mesh rotation={[Math.PI / 2.2, 0, 0]}>
            <torusGeometry args={[0.18, 0.018, 8, 32]} />
            <meshStandardMaterial color="#e7c64a" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.18, 0.04]}>
            <coneGeometry args={[0.05, 0.09, 4]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} metalness={0.4} />
          </mesh>
        </group>
      );
    case "a3":
      // Snapback hat
      return (
        <group position={[0, headY + headR * 0.85, 0]}>
          <mesh>
            <cylinderGeometry args={[headR + 0.02, headR + 0.04, 0.18, 22]} />
            <meshStandardMaterial color="#15151c" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.05, headR + 0.05]}>
            <boxGeometry args={[headR * 2.2, 0.04, 0.28]} />
            <meshStandardMaterial color="#15151c" roughness={0.7} />
          </mesh>
          {/* Logo */}
          <mesh position={[0, 0.03, headR + 0.04]}>
            <circleGeometry args={[0.045, 16]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} />
          </mesh>
        </group>
      );
    case "a4":
      // Watch on right wrist
      return (
        <group position={[wristR, wristY, 0.05]}>
          <mesh>
            <boxGeometry args={[0.13, 0.13, 0.06]} />
            <meshStandardMaterial color="#e7c64a" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.01, 16]} />
            <meshStandardMaterial color="#0a0a0f" />
          </mesh>
          <mesh position={[0, 0.02, 0.04]}>
            <boxGeometry args={[0.005, 0.025, 0.005]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
          </mesh>
        </group>
      );
    case "a5":
      // Backpack behind
      return (
        <group position={[0, torsoCenterY, -body.chest - 0.12]}>
          <mesh castShadow>
            <boxGeometry args={[0.55, torsoH * 0.8, 0.22]} />
            <meshStandardMaterial color="#15151c" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.05, 0.115]}>
            <boxGeometry args={[0.42, torsoH * 0.45, 0.005]} />
            <meshStandardMaterial color="#1d1d28" />
          </mesh>
          <mesh position={[0, 0, 0.12]}>
            <boxGeometry args={[0.55, 0.025, 0.001]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} />
          </mesh>
          {/* Straps */}
          <mesh position={[-0.18, torsoH * 0.35, body.chest + 0.12]}>
            <boxGeometry args={[0.06, torsoH * 0.7, 0.04]} />
            <meshStandardMaterial color="#15151c" roughness={0.8} />
          </mesh>
          <mesh position={[0.18, torsoH * 0.35, body.chest + 0.12]}>
            <boxGeometry args={[0.06, torsoH * 0.7, 0.04]} />
            <meshStandardMaterial color="#15151c" roughness={0.8} />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}

/* ===================================================================== */

export default function Avatar3D({
  bodyId,
  outfitId,
  accessoryId,
  accent,
}: {
  bodyId: string;
  outfitId: string;
  accessoryId: string;
  accent: string;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  useEffect(() => setSupported(detectWebGL()), []);

  if (supported === false) {
    return (
      <div
        className="w-full h-full flex items-center justify-center text-center text-white/60 text-sm"
        style={{ background: `radial-gradient(closest-side, ${accent}33, transparent)` }}
      >
        <span>3D preview unavailable<br />in this browser</span>
      </div>
    );
  }
  if (supported === null) return null;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0.0, 10.5], fov: 32 }}
      gl={{ antialias: true, alpha: true, premultipliedAlpha: false }}
      onCreated={({ gl, scene }) => {
        scene.background = null;
        gl.setClearColor(0x000000, 0);
      }}
      style={{ width: "100%", height: "100%", background: "transparent" }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[3, 4, 4]}
        intensity={1.1}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-3, 2, -2]} intensity={1.6} color={accent} />
      <pointLight position={[3, -1, -3]} intensity={0.7} color={"#ff5a28"} />

      <Suspense fallback={null}>
        <group scale={0.78} position={[0, 0.1, 0]}>
          <Character bodyId={bodyId} outfitId={outfitId} accessoryId={accessoryId} accent={accent} />
        </group>
        <ContactShadows position={[0, -0.85, 0]} opacity={0.5} scale={5} blur={2.6} far={2.5} />
      </Suspense>

      <OrbitControls
        target={[0, 0.0, 0]}
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI / 2.6}
        maxPolarAngle={Math.PI / 1.8}
        rotateSpeed={0.6}
      />
    </Canvas>
  );
}
