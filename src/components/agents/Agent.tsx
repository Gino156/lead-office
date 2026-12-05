import { useRef } from 'react';
import { Html, Sparkles } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import CharacterAsset from './CharacterAsset';
import { AGENTS, VIS_LABEL, type AgentId } from '../../data/simulation';
import { engine, useLeadSimulation } from '../../hooks/useLeadSimulation';

/** One agent in the world: moves with the engine, shows a status badge, speech bubble and selection ring. */
export default function Agent({ id }: { id: AgentId }) {
  const def = AGENTS[id];
  const rt = engine.runtimes[id];
  const pos = useRef<THREE.Group>(null);
  const rot = useRef<THREE.Group>(null);
  const gem = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const { agents, selected, actions } = useLeadSimulation();
  const view = agents[id];

  useFrame(({ clock }) => {
    if (!pos.current || !rot.current) return;
    pos.current.position.set(rt.x, 0, rt.z);
    rot.current.rotation.y = rt.yaw;
    const t = clock.elapsedTime;
    if (gem.current) { gem.current.rotation.y = t * 2; gem.current.position.y = 2.2 + Math.sin(t * 3 + id.length) * 0.07; }
    if (ring.current) ring.current.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
  });

  return (
    <group ref={pos}>
      <group
        ref={rot}
        onClick={(e) => { e.stopPropagation(); actions.selectAgent(id); }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <CharacterAsset id={id} />
        {/* invisible, slightly fat hit target so agents are easy to click */}
        <mesh position={[0, 0.85, 0]} visible={false}>
          <capsuleGeometry args={[0.55, 1.1, 2, 6]} />
          <meshBasicMaterial />
        </mesh>
      </group>

      {/* floating status gem */}
      <mesh ref={gem} position={[0, 2.2, 0]}>
        <octahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={2.2} flatShading />
      </mesh>

      {/* selection ring */}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position={[0, 0.06, 0]} visible={selected === id}>
        <ringGeometry args={[0.62, 0.78, 32]} />
        <meshBasicMaterial color={def.color} transparent opacity={0.9} />
      </mesh>

      {view.vis === 'celebrate' && (
        <Sparkles count={26} scale={[1.8, 2.4, 1.8]} position={[0, 1.2, 0]} size={6} speed={0.9} color={def.color} />
      )}

      {/* speech bubble + name badge */}
      <Html position={[0, 2.6, 0]} center zIndexRange={[40, 0]} style={{ pointerEvents: 'none' }}>
        <div className="flex select-none flex-col items-center gap-1">
          {view.bubble && (
            <div
              className="w-max max-w-[230px] rounded-2xl rounded-bl-sm bg-white px-3 py-1.5 text-[13px] font-medium leading-snug text-slate-900 shadow-lg"
              style={{ border: `2px solid ${def.color}` }}
            >
              {view.bubble}
            </div>
          )}
          <div
            className="flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-slate-900 shadow"
            style={{ background: def.color }}
          >
            {def.name}
            <span className="font-normal opacity-70">{VIS_LABEL[view.vis]}</span>
          </div>
        </div>
      </Html>
    </group>
  );
}
