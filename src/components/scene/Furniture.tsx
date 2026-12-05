import { useRef, type ReactNode } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AssetWrapper } from './AssetWrapper';
import { FONT_URL, FURNITURE_MODELS, FURNITURE_TUNING } from '../../data/assets';
import { AGENTS, type StationId } from '../../data/simulation';
import { engine } from '../../hooks/useLeadSimulation';
import type { Kpis } from '../../hooks/useLeadSimulation';

type V3 = [number, number, number];

/* ----------------------------- tiny primitives ---------------------------- */

export function Box({
  size, position = [0, 0, 0], rotation, color, emissive, emissiveIntensity = 0, opacity = 1, cast = true,
}: {
  size: V3; position?: V3; rotation?: V3; color: string; emissive?: string;
  emissiveIntensity?: number; opacity?: number; cast?: boolean;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow={cast && opacity === 1} receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color} flatShading emissive={emissive ?? '#000000'} emissiveIntensity={emissiveIntensity}
        transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1}
      />
    </mesh>
  );
}

const T = ({ children, position, size, color, anchorX }: {
  children: ReactNode; position: V3; size: number; color?: string; anchorX?: 'left' | 'center' | 'right';
}) => (
  <Text font={FONT_URL} position={position} fontSize={size} color={color ?? '#ffffff'} anchorX={anchorX ?? 'center'} anchorY="middle">
    {children}
  </Text>
);

/* -------------------------------- Monitors -------------------------------- */

export function Monitor({ position, rotationY = 0, stationId, color, width = 0.95 }: {
  position: V3; rotationY?: number; stationId: StationId; color: string; width?: number;
}) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((_, dt) => {
    if (!mat.current) return;
    const target = engine.active[stationId] ? 1.9 : 0.45;
    mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, target, 6, dt);
  });
  return (
    <AssetWrapper
      modelUrl={FURNITURE_MODELS.monitor} position={position} rotationY={rotationY}
      modelScale={FURNITURE_TUNING.scale} modelRotationY={FURNITURE_TUNING.rotationY}
      fallback={
        <group>
          <Box size={[0.4, 0.04, 0.28]} position={[0, 0.02, 0]} color="#2b3445" />
          <Box size={[0.12, 0.32, 0.12]} position={[0, 0.18, 0]} color="#2b3445" />
          <group position={[0, 0.65, 0]}>
            <Box size={[width, 0.62, 0.06]} color="#1a2233" />
            <mesh position={[0, 0, 0.034]}>
              <planeGeometry args={[width - 0.1, 0.52]} />
              <meshStandardMaterial ref={mat} color="#0b1220" emissive={color} emissiveIntensity={0.45} />
            </mesh>
            {[0.15, 0.04, -0.07].map((y, i) => (
              <Box key={i} size={[(width - 0.3) * (0.9 - i * 0.2), 0.035, 0.004]} position={[-0.05, y, 0.04]}
                color="#ffffff" emissive="#ffffff" emissiveIntensity={0.9} cast={false} />
            ))}
          </group>
        </group>
      }
    />
  );
}

/* ---------------------------- Desks & workstations ------------------------ */

export function Desk({ width = 2.2, color = '#e0a46a' }: { width?: number; color?: string }) {
  return (
    <AssetWrapper
      modelUrl={FURNITURE_MODELS.desk} modelScale={FURNITURE_TUNING.scale} modelRotationY={FURNITURE_TUNING.rotationY}
      fallback={
        <group>
          <Box size={[width, 0.1, 1.0]} position={[0, 0.95, 0]} color={color} />
          <Box size={[0.1, 0.9, 0.9]} position={[-(width / 2 - 0.08), 0.45, 0]} color="#b97b45" />
          <Box size={[0.1, 0.9, 0.9]} position={[width / 2 - 0.08, 0.45, 0]} color="#b97b45" />
          <Box size={[width - 0.2, 0.6, 0.05]} position={[0, 0.6, -0.4]} color="#c78950" />
          <Box size={[0.55, 0.03, 0.2]} position={[0, 1.015, 0.22]} color="#2b3445" />
          <Box size={[0.09, 0.03, 0.12]} position={[0.5, 1.015, 0.24]} color="#2b3445" />
          <mesh position={[-width / 2 + 0.35, 1.1, 0.2]} castShadow>
            <cylinderGeometry args={[0.07, 0.06, 0.16, 8]} />
            <meshStandardMaterial color="#f8fafc" flatShading />
          </mesh>
        </group>
      }
    />
  );
}

export function Workstation({ position, width = 2.2, monitors = 1, stationId, accent }: {
  position: V3; width?: number; monitors?: 1 | 2; stationId: StationId; accent: string;
}) {
  return (
    <group position={position}>
      <Desk width={width} />
      {monitors === 1 ? (
        <Monitor position={[0, 1.0, -0.22]} stationId={stationId} color={accent} />
      ) : (
        <>
          <Monitor position={[-0.62, 1.0, -0.2]} rotationY={0.2} stationId={stationId} color={accent} />
          <Monitor position={[0.62, 1.0, -0.2]} rotationY={-0.2} stationId={stationId} color={accent} />
        </>
      )}
    </group>
  );
}

export function Rug({ position, size, color }: { position: [number, number]; size: [number, number]; color: string }) {
  return (
    <mesh position={[position[0], 0.025, position[1]]} receiveShadow>
      <boxGeometry args={[size[0], 0.05, size[1]]} />
      <meshStandardMaterial color={color} flatShading />
    </mesh>
  );
}

/* ------------------------------- Server racks ----------------------------- */

function Led({ position, color, phase }: { position: V3; color: string; phase: number }) {
  const m = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (!m.current) return;
    const boost = engine.active.server ? 1.7 : 1;
    m.current.emissiveIntensity = (1.3 + Math.sin(clock.elapsedTime * (2 + phase) + phase * 6) * 0.9) * boost;
  });
  return (
    <mesh position={position}>
      <boxGeometry args={[0.07, 0.05, 0.02]} />
      <meshStandardMaterial ref={m} color={color} emissive={color} emissiveIntensity={1.5} />
    </mesh>
  );
}

export function ServerRack({ position }: { position: V3 }) {
  return (
    <AssetWrapper
      modelUrl={FURNITURE_MODELS.serverRack} position={position}
      modelScale={FURNITURE_TUNING.scale} modelRotationY={FURNITURE_TUNING.rotationY}
      fallback={
        <group>
          <Box size={[1, 2.4, 0.9]} position={[0, 1.2, 0]} color="#2a3553" />
          <Box size={[1.06, 0.08, 0.96]} position={[0, 2.42, 0]} color="#1b2540" />
          {Array.from({ length: 7 }).map((_, i) => (
            <group key={i} position={[0, 0.4 + i * 0.3, 0.46]}>
              <Box size={[0.86, 0.22, 0.04]} color="#3b4a72" cast={false} />
              <Led position={[0.3, 0, 0.03]} color={i % 3 === 0 ? '#4ade80' : '#22d3ee'} phase={i * 0.7 + position[0]} />
              <Led position={[0.2, 0, 0.03]} color="#22d3ee" phase={i * 0.4 + 1 + position[0]} />
              <Box size={[0.4, 0.03, 0.01]} position={[-0.2, 0, 0.03]} color="#1b2540" cast={false} />
            </group>
          ))}
        </group>
      }
    />
  );
}

/* --------------------------------- Plants --------------------------------- */

export function Plant({ position, scale = 1 }: { position: V3; scale?: number }) {
  return (
    <AssetWrapper
      modelUrl={FURNITURE_MODELS.plant} position={position}
      modelScale={FURNITURE_TUNING.scale} modelRotationY={FURNITURE_TUNING.rotationY}
      fallback={
        <group scale={scale}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.2, 0.44, 7]} />
            <meshStandardMaterial color="#c0704a" flatShading />
          </mesh>
          {([[0, 0.78, 0, 0.34, '#4f9d62'], [0.12, 1.12, 0.05, 0.27, '#5fb573'], [-0.08, 1.4, -0.04, 0.2, '#79cc8a']] as const).map((l, i) => (
            <mesh key={i} position={[l[0], l[1], l[2]]} castShadow>
              <icosahedronGeometry args={[l[3], 0]} />
              <meshStandardMaterial color={l[4]} flatShading />
            </mesh>
          ))}
        </group>
      }
    />
  );
}

/* ------------------------------ Coffee station ---------------------------- */

export function CoffeeStation({ position, rotationY = 0 }: { position: V3; rotationY?: number }) {
  const steam = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!steam.current) return;
    steam.current.visible = !!engine.active.coffee;
    steam.current.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.7 + i * 0.33) % 1;
      c.position.y = 0.1 + t * 0.5;
      c.scale.setScalar(0.5 + t * 0.7);
    });
  });
  return (
    <AssetWrapper
      modelUrl={FURNITURE_MODELS.coffeeStation} position={position} rotationY={rotationY}
      modelScale={FURNITURE_TUNING.scale} modelRotationY={FURNITURE_TUNING.rotationY}
      fallback={
        <group>
          <Box size={[0.8, 1.0, 2.0]} position={[0, 0.5, 0]} color="#d99a5d" />
          <Box size={[0.86, 0.08, 2.06]} position={[0, 1.02, 0]} color="#f1d9b8" />
          <Box size={[0.5, 0.6, 0.5]} position={[-0.05, 1.36, -0.3]} color="#c4453a" />
          <Box size={[0.52, 0.1, 0.52]} position={[-0.05, 1.7, -0.3]} color="#7f2b25" />
          <Box size={[0.3, 0.04, 0.3]} position={[0.1, 1.08, -0.3]} color="#334155" />
          <mesh position={[0.12, 1.2, -0.3]} castShadow>
            <cylinderGeometry args={[0.07, 0.055, 0.12, 8]} />
            <meshStandardMaterial color="#f8fafc" flatShading />
          </mesh>
          <Box size={[0.3, 0.22, 0.3]} position={[0, 1.17, 0.5]} color="#8b5a2b" />
          <Box size={[0.3, 0.22, 0.3]} position={[0, 1.17, 0.85]} color="#e5e7eb" />
          <group ref={steam} position={[0.12, 1.3, -0.3]} visible={false}>
            {[0, 1, 2].map((i) => (
              <mesh key={i}>
                <icosahedronGeometry args={[0.05, 0]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.6} flatShading />
              </mesh>
            ))}
          </group>
        </group>
      }
    />
  );
}

/* ------------------------------ Glass partition --------------------------- */

export function GlassPartition({ position, length = 4, rotationY = 0 }: { position: V3; length?: number; rotationY?: number }) {
  return (
    <AssetWrapper
      modelUrl={FURNITURE_MODELS.glassPartition} position={position} rotationY={rotationY}
      modelScale={FURNITURE_TUNING.scale} modelRotationY={FURNITURE_TUNING.rotationY}
      fallback={
        <group>
          <mesh position={[0, 1.1, 0]}>
            <boxGeometry args={[length, 1.9, 0.04]} />
            <meshStandardMaterial color="#a8e6ff" transparent opacity={0.22} depthWrite={false} />
          </mesh>
          <Box size={[length + 0.1, 0.1, 0.1]} position={[0, 0.1, 0]} color="#e2e8f0" />
          <Box size={[length + 0.1, 0.08, 0.1]} position={[0, 2.05, 0]} color="#e2e8f0" />
          {[-length / 2, 0, length / 2].map((x, i) => (
            <Box key={i} size={[0.08, 2.0, 0.1]} position={[x, 1.05, 0]} color="#e2e8f0" />
          ))}
        </group>
      }
    />
  );
}

/* --------------------------------- Sofa ----------------------------------- */

export function Sofa({ position, rotationY = 0 }: { position: V3; rotationY?: number }) {
  return (
    <AssetWrapper
      modelUrl={FURNITURE_MODELS.sofa} position={position} rotationY={rotationY}
      modelScale={FURNITURE_TUNING.scale} modelRotationY={FURNITURE_TUNING.rotationY}
      fallback={
        <group>
          <Box size={[2.4, 0.45, 0.95]} position={[0, 0.3, 0]} color="#5b7fa6" />
          <Box size={[2.4, 0.7, 0.28]} position={[0, 0.85, -0.34]} color="#4d6f95" />
          <Box size={[0.28, 0.6, 0.95]} position={[-1.2, 0.55, 0]} color="#4d6f95" />
          <Box size={[0.28, 0.6, 0.95]} position={[1.2, 0.55, 0]} color="#4d6f95" />
          <Box size={[0.6, 0.3, 0.2]} position={[-0.6, 0.7, -0.05]} color="#f4b860" />
        </group>
      }
    />
  );
}

/* ------------------------------ Wall screens ------------------------------ */

export function Whiteboard({ position, score, company }: { position: V3; score: number; company: string }) {
  return (
    <AssetWrapper
      modelUrl={FURNITURE_MODELS.whiteboard} position={position}
      modelScale={FURNITURE_TUNING.scale} modelRotationY={FURNITURE_TUNING.rotationY}
      fallback={
        <group>
          <Box size={[3.2, 2.0, 0.08]} color="#cbd5e1" />
          <Box size={[3.04, 1.84, 0.06]} position={[0, 0, 0.03]} color="#f8fafc" />
          <Box size={[1.4, 0.06, 0.1]} position={[0, -1.06, 0.06]} color="#94a3b8" />
          {([[1.0, 0.55, '#a78bfa'], [0.7, 0.3, '#fbbf24'], [0.85, 0.05, '#22d3ee'], [0.5, -0.2, '#34d399']] as const).map((r, i) => (
            <Box key={i} size={[r[0], 0.07, 0.01]} position={[-1.2 + r[0] / 2, r[1], 0.065]} color={r[2]} cast={false} />
          ))}
          <T position={[0.85, 0.45, 0.08]} size={0.2} color="#475569">Latest ICP fit</T>
          <T position={[0.85, -0.05, 0.08]} size={0.55} color="#7c3aed">{`${score}`}</T>
          <T position={[0.85, -0.52, 0.08]} size={0.15} color="#475569">{company}</T>
        </group>
      }
    />
  );
}

export function KanbanWall({ position, kpis }: { position: V3; kpis: Kpis }) {
  const cols = [
    { title: 'Scraped', v: kpis.scraped, color: AGENTS.scout.color },
    { title: 'Qualified', v: kpis.qualified, color: AGENTS.nova.color },
    { title: 'Contacted', v: kpis.sent, color: AGENTS.blaze.color },
    { title: 'Booked', v: kpis.meetings, color: AGENTS.ace.color },
  ];
  return (
    <group position={position}>
      <Box size={[6.0, 2.8, 0.14]} color="#10172b" />
      <T position={[-2.75, 1.17, 0.09]} size={0.2} anchorX="left" color="#cbd5e1">Live pipeline</T>
      {cols.map((c, i) => {
        const x = -2.1 + i * 1.4;
        const cards = 1 + (c.v % 4);
        return (
          <group key={c.title} position={[x, -0.1, 0.08]}>
            <Box size={[1.25, 1.95, 0.03]} color="#1d2845" cast={false} />
            <Box size={[1.25, 0.3, 0.04]} position={[0, 0.82, 0.02]} color={c.color} cast={false} />
            <T position={[0, 0.82, 0.05]} size={0.17} color="#0b1220">{c.title}</T>
            <T position={[0, 0.42, 0.04]} size={0.3} color="#ffffff">{c.v.toLocaleString('en-US')}</T>
            {Array.from({ length: cards }).map((_, k) => (
              <Box key={k} size={[1.0, 0.2, 0.03]} position={[0, 0.02 - k * 0.27, 0.03]} color={c.color}
                emissive={c.color} emissiveIntensity={0.55} cast={false} />
            ))}
          </group>
        );
      })}
    </group>
  );
}

export function RevenueBoard({ position, kpis, bookedDays }: { position: V3; kpis: Kpis; bookedDays: number[] }) {
  return (
    <group position={position}>
      <Box size={[2.6, 2.7, 0.14]} color="#10172b" />
      <T position={[0, 1.08, 0.09]} size={0.17} color="#cbd5e1">Revenue and calendar</T>
      <T position={[0, 0.62, 0.09]} size={0.36} color={AGENTS.ace.color}>{`$${kpis.pipeline.toLocaleString('en-US')}`}</T>
      <T position={[0, 0.27, 0.09]} size={0.14} color="#94a3b8">estimated pipeline</T>
      <group position={[0, -0.45, 0.09]}>
        {Array.from({ length: 14 }).map((_, i) => {
          const col = i % 7;
          const row = Math.floor(i / 7);
          const booked = bookedDays.includes(i);
          return (
            <Box key={i} size={[0.28, 0.28, 0.03]} position={[(col - 3) * 0.33, 0.2 - row * 0.33, 0]}
              color={booked ? AGENTS.ace.color : '#26335a'} emissive={booked ? AGENTS.ace.color : '#000000'}
              emissiveIntensity={booked ? 0.8 : 0} cast={false} />
          );
        })}
      </group>
      <T position={[0, -1.05, 0.09]} size={0.15} color="#e2e8f0">{`${kpis.meetings} meetings booked`}</T>
    </group>
  );
}

export function WallWindow({ position, rotationY = 0, width = 1.6 }: { position: V3; rotationY?: number; width?: number }) {
  return (
    <group position={position} rotation-y={rotationY}>
      <Box size={[width + 0.2, 1.4, 0.1]} color="#fff7ed" />
      <Box size={[width, 1.2, 0.06]} position={[0, 0, 0.04]} color="#bfe6ff" emissive="#bfe6ff" emissiveIntensity={0.6} cast={false} />
      <Box size={[0.06, 1.2, 0.08]} position={[0, 0, 0.06]} color="#fff7ed" cast={false} />
      <Box size={[width, 0.06, 0.08]} position={[0, 0, 0.06]} color="#fff7ed" cast={false} />
    </group>
  );
}
