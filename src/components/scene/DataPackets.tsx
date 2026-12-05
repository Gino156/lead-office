import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { engine } from '../../hooks/useLeadSimulation';

const SLOTS = 24;

/** Glowing data packets that arc between stations. State lives in the engine; this only draws it. */
export default function DataPackets() {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame(() => {
    for (let i = 0; i < SLOTS; i++) {
      const g = groups.current[i];
      if (!g) continue;
      const p = engine.packets[i];
      if (!p) { g.visible = false; continue; }
      const t = Math.min(1, p.t / p.dur);
      const e = t * t * (3 - 2 * t);
      g.visible = true;
      g.position.set(
        p.from[0] + (p.to[0] - p.from[0]) * e,
        p.from[1] + (p.to[1] - p.from[1]) * e + Math.sin(Math.PI * e) * 1.3,
        p.from[2] + (p.to[2] - p.from[2]) * e,
      );
      g.rotation.y += 0.12;
      g.rotation.x += 0.07;
      const m = mats.current[i];
      if (m) { m.color.set(p.color); m.emissive.set(p.color); }
    }
  });

  return (
    <group>
      {Array.from({ length: SLOTS }).map((_, i) => (
        <group key={i} ref={(el) => { groups.current[i] = el; }} visible={false}>
          <mesh>
            <octahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial ref={(el) => { mats.current[i] = el; }} color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2.6} flatShading />
          </mesh>
          <mesh scale={1.7}>
            <icosahedronGeometry args={[0.2, 0]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.12} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
