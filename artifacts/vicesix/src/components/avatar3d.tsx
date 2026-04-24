import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  ContactShadows,
  useGLTF,
  Center,
  Bounds,
} from "@react-three/drei";
import * as THREE from "three";

const MODEL_URL = `${import.meta.env.BASE_URL}character.glb`;

useGLTF.preload(MODEL_URL);

function detectWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

function Model({ accent }: { accent: string }) {
  const group = useRef<THREE.Group>(null!);
  const { scene } = useGLTF(MODEL_URL);

  useEffect(() => {
    scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  }, [scene]);

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.35;
  });

  return (
    <group ref={group}>
      {/* Subtle accent rim glow plane behind */}
      <mesh position={[0, 0, -2]}>
        <planeGeometry args={[6, 6]} />
        <meshBasicMaterial color={accent} transparent opacity={0.0} />
      </mesh>
      <Center>
        <primitive object={scene} />
      </Center>
    </group>
  );
}

export default function Avatar3D({ accent }: { accent: string }) {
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
      camera={{ position: [0, 0.4, 4.5], fov: 35 }}
      gl={{ antialias: true, alpha: true, premultipliedAlpha: false }}
      onCreated={({ gl, scene }) => {
        scene.background = null;
        gl.setClearColor(0x000000, 0);
      }}
      style={{ width: "100%", height: "100%", background: "transparent" }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[3, 5, 4]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-3, 2, -2]} intensity={1.6} color={accent} />
      <pointLight position={[3, -1, -3]} intensity={0.7} color="#ff5a28" />

      <Suspense fallback={null}>
        <Bounds fit clip observe margin={1.15}>
          <Model accent={accent} />
        </Bounds>
        <ContactShadows position={[0, -1.1, 0]} opacity={0.55} scale={6} blur={2.6} far={3} />
      </Suspense>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI / 2.6}
        maxPolarAngle={Math.PI / 1.8}
        rotateSpeed={0.6}
      />
    </Canvas>
  );
}
