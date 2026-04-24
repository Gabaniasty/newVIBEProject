import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  ContactShadows,
  useGLTF,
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

const TARGET_HEIGHT = 2.6; // world units the model should occupy

function Model() {
  const rotator = useRef<THREE.Group>(null!);
  const { scene } = useGLTF(MODEL_URL);

  const { offset, scale } = useMemo(() => {
    scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
      }
    });
    scene.updateMatrixWorld(true);

    // Measure ONLY the visible mesh geometry — ignore lights/cameras/empties
    const box = new THREE.Box3();
    let any = false;
    scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry) {
        box.expandByObject(m);
        any = true;
      }
    });
    if (!any) box.setFromObject(scene);

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const s = size.y > 0.0001 ? TARGET_HEIGHT / size.y : 1;
    return {
      offset: [-center.x * s, -center.y * s, -center.z * s] as [number, number, number],
      scale: s,
    };
  }, [scene]);

  useFrame((_, dt) => {
    if (rotator.current) rotator.current.rotation.y += dt * 0.4;
  });

  return (
    <group ref={rotator}>
      <group position={offset} scale={scale}>
        <primitive object={scene} />
      </group>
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
      camera={{ position: [0, 0.0, 4.5], fov: 35, near: 0.05, far: 100 }}
      gl={{ antialias: true, alpha: true, premultipliedAlpha: false, logarithmicDepthBuffer: true }}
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
        shadow-bias={-0.0005}
      />
      <pointLight position={[-3, 2, -2]} intensity={1.6} color={accent} />
      <pointLight position={[3, -1, -3]} intensity={0.7} color="#ff5a28" />

      <Suspense fallback={null}>
        <Model />
        <ContactShadows position={[0, -TARGET_HEIGHT / 2, 0]} opacity={0.55} scale={5} blur={2.6} far={3} />
      </Suspense>

      <OrbitControls
        target={[0, 0, 0]}
        enablePan={false}
        enableZoom={true}
        zoomSpeed={0.8}
        minDistance={4.2}
        maxDistance={8}
        minPolarAngle={Math.PI / 2.6}
        maxPolarAngle={Math.PI / 1.8}
        rotateSpeed={0.6}
      />
    </Canvas>
  );
}
