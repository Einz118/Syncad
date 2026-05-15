"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { DiffOverlayUrls } from "@/lib/types";
import { useMprStore } from "@/store/use-mpr-store";
import { ViewerErrorBoundary } from "@/components/viewer-error-boundary";

function DiffMesh({
  url,
  color,
  opacity,
  wireframe = false,
}: {
  url: string;
  color: string;
  opacity: number;
  wireframe?: boolean;
}) {
  const geometry = useLoader(PLYLoader, url);
  const addAnnotation = useMprStore((state) => state.addAnnotation);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: color === "#3f3f46" ? 0 : 0.12,
        transparent: opacity < 1,
        opacity,
        wireframe,
        roughness: 0.62,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }),
    [color, opacity, wireframe],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh
      geometry={geometry}
      material={material}
      onClick={(event) => {
        event.stopPropagation();
        addAnnotation([event.point.x, event.point.y, event.point.z]);
      }}
    />
  );
}

function AnnotationPins() {
  const annotations = useMprStore((state) => state.annotations);
  const selectedId = useMprStore((state) => state.selectedId);
  const selectAnnotation = useMprStore((state) => state.selectAnnotation);
  return annotations.map((annotation) => (
    <Html key={annotation.id} position={annotation.position} center>
      <button
        className={`grid h-7 w-7 place-items-center rounded-full border text-xs font-semibold shadow-xl ${
          selectedId === annotation.id
            ? "border-emerald-300 bg-emerald-400 text-zinc-950"
            : "border-zinc-500 bg-zinc-950 text-zinc-100"
        }`}
        onClick={() => selectAnnotation(annotation.id)}
      >
        {annotation.index}
      </button>
    </Html>
  ));
}

function CameraRig({ controlsRef }: { controlsRef: React.RefObject<OrbitControlsImpl | null> }) {
  const selectedId = useMprStore((state) => state.selectedId);
  const annotation = useMprStore((state) => state.annotations.find((item) => item.id === selectedId));
  const target = useMemo(
    () => (annotation ? new THREE.Vector3(...annotation.position) : null),
    [annotation],
  );
  useFrame(() => {
    if (!target || !controlsRef.current) return;
    controlsRef.current.target.lerp(target, 0.12);
    controlsRef.current.update();
  });
  return null;
}

function Scene({ urls }: { urls: DiffOverlayUrls }) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const unchangedOpacity = useMprStore((state) => state.unchangedOpacity);
  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[5, 7, 4]} intensity={1.65} />
      <gridHelper args={[10, 32, "#27272a", "#18181b"]} position={[0, -1.2, 0]} />
      <Suspense fallback={null}>
        <DiffMesh url={urls.unchanged} color="#3f3f46" opacity={unchangedOpacity} />
        <DiffMesh url={urls.added} color="#10b981" opacity={0.96} />
        <DiffMesh url={urls.removed} color="#f43f5e" opacity={0.95} wireframe />
      </Suspense>
      <AnnotationPins />
      <OrbitControls ref={controlsRef} makeDefault enableDamping />
      <CameraRig controlsRef={controlsRef} />
    </>
  );
}

export function Viewer3D({ urls }: { urls: DiffOverlayUrls }) {
  return (
    <ViewerErrorBoundary>
      <Canvas
        camera={{ position: [4, 3, 5], fov: 45, near: 0.01, far: 10000 }}
        fallback={<div className="grid h-full place-items-center">WebGL unavailable</div>}
      >
        <color attach="background" args={["#09090b"]} />
        <Scene urls={urls} />
      </Canvas>
    </ViewerErrorBoundary>
  );
}
