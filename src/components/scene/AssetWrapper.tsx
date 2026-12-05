import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

/** Catches a failed .glb load (404, bad file) and renders the procedural fallback instead. */
export class AssetBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) {
    console.warn('[AssetWrapper] model failed to load, using the low-poly fallback.', err);
  }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function GLTFModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => {
    const c = cloneSkinned(scene);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    return c;
  }, [scene]);
  return <primitive object={obj} />;
}

interface AssetWrapperProps {
  /** Path under /public, e.g. '/models/furniture/desk.glb'. Omit to use the procedural fallback. */
  modelUrl?: string;
  /** Built-in low-poly mesh, shown when there is no modelUrl, while loading, or if loading fails. */
  fallback: ReactNode;
  position?: [number, number, number];
  rotationY?: number;
  /** Scale / rotation applied to the imported model only (not the fallback). */
  modelScale?: number;
  modelRotationY?: number;
  /** Custom renderer for the loaded model (used for animated characters). */
  renderModel?: (url: string) => ReactNode;
  children?: ReactNode;
}

/**
 * Swappable asset slot. Everything in the office goes through this, so replacing a mesh
 * with a KayKit / Kenney .glb is a one-line change in src/data/assets.ts.
 */
export function AssetWrapper({
  modelUrl, fallback, position = [0, 0, 0], rotationY = 0, modelScale = 1, modelRotationY = 0, renderModel, children,
}: AssetWrapperProps) {
  return (
    <group position={position} rotation-y={rotationY}>
      {modelUrl ? (
        <AssetBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <group scale={modelScale} rotation-y={modelRotationY}>
              {renderModel ? renderModel(modelUrl) : <GLTFModel url={modelUrl} />}
            </group>
          </Suspense>
        </AssetBoundary>
      ) : (
        fallback
      )}
      {children}
    </group>
  );
}
