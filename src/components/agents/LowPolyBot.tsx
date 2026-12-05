import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AgentDef, VisualState } from '../../data/simulation';
import { engine } from '../../hooks/useLeadSimulation';

const D = THREE.MathUtils.damp;

/**
 * Procedural capsule character with visor, accessory and articulated limbs.
 * Forward is +z. Animation is driven by the engine's visual state (walk, type, handoff, ...).
 */
export default function LowPolyBot({ def, getVis }: { def: AgentDef; getVis: () => VisualState }) {
  const root = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const cup = useRef<THREE.Mesh>(null);
  const orb = useRef<THREE.Mesh>(null);
  const seed = useRef(def.name.length * 1.7).current;

  useFrame((_, dt) => {
    if (!root.current || !armL.current || !armR.current || !legL.current || !legR.current || !body.current) return;
    const vis = getVis();
    const t = engine.animT + seed;
    let bob = 0, jump = 0, lean = 0, aL = 0, aR = 0, lL = 0, lR = 0, tilt = 0;

    switch (vis) {
      case 'walk': {
        const w = Math.sin(t * 9);
        bob = Math.abs(w) * 0.07; lL = w * 0.7; lR = -w * 0.7; aL = -w * 0.6; aR = w * 0.6; lean = 0.1;
        break;
      }
      case 'type':
        aL = -1.15 + Math.sin(t * 22) * 0.14; aR = -1.15 + Math.sin(t * 22 + 2) * 0.14;
        lean = 0.08; tilt = Math.sin(t * 3) * 0.05;
        break;
      case 'handoff':
        aR = -1.45; aL = -0.15; lean = 0.1 + Math.sin(t * 5) * 0.03;
        break;
      case 'celebrate':
        jump = Math.abs(Math.sin(t * 7)) * 0.45;
        aL = -2.6 + Math.sin(t * 14) * 0.3; aR = -2.6 - Math.sin(t * 14) * 0.3;
        break;
      case 'coffee':
        aR = -2.1 + Math.sin(t * 2) * 0.05; aL = 0.05; lean = -0.05;
        break;
      case 'point':
        aR = -1.95 + Math.sin(t * 2) * 0.1; aL = -0.1; lean = 0.05;
        break;
      default:
        bob = Math.sin(t * 2) * 0.015; aL = Math.sin(t * 1.5) * 0.05; aR = -aL;
    }

    root.current.position.y = bob + jump;
    body.current.rotation.x = D(body.current.rotation.x, lean, 10, dt);
    body.current.rotation.z = D(body.current.rotation.z, tilt, 10, dt);
    armL.current.rotation.x = D(armL.current.rotation.x, aL, 14, dt);
    armR.current.rotation.x = D(armR.current.rotation.x, aR, 14, dt);
    legL.current.rotation.x = D(legL.current.rotation.x, lL, 14, dt);
    legR.current.rotation.x = D(legR.current.rotation.x, lR, 14, dt);
    if (cup.current) cup.current.visible = vis === 'coffee';
    if (orb.current) orb.current.visible = vis === 'handoff';
  });

  const c = def.color;
  const dark = def.dark;

  return (
    <group ref={root}>
      {/* legs */}
      {([[-0.16, legL], [0.16, legR]] as const).map(([x, ref], i) => (
        <group key={i} ref={ref} position={[x, 0.45, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.22, 3, 8]} />
            <meshStandardMaterial color={dark} flatShading />
          </mesh>
          <mesh position={[0, -0.4, 0.05]} castShadow>
            <boxGeometry args={[0.2, 0.08, 0.3]} />
            <meshStandardMaterial color="#1f2937" flatShading />
          </mesh>
        </group>
      ))}

      <group ref={body}>
        {/* torso capsule */}
        <mesh position={[0, 1.0, 0]} castShadow>
          <capsuleGeometry args={[0.32, 0.55, 4, 10]} />
          <meshStandardMaterial color={c} flatShading />
        </mesh>
        {/* belt + chest badge + backpack */}
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.335, 0.335, 0.07, 10]} />
          <meshStandardMaterial color="#1f2937" flatShading />
        </mesh>
        <mesh position={[0, 0.98, 0.32]}>
          <boxGeometry args={[0.16, 0.16, 0.03]} />
          <meshStandardMaterial color="#ffffff" emissive={c} emissiveIntensity={0.6} flatShading />
        </mesh>
        <mesh position={[0, 1.0, -0.36]} castShadow>
          <boxGeometry args={[0.42, 0.5, 0.18]} />
          <meshStandardMaterial color={dark} flatShading />
        </mesh>
        {/* visor */}
        <mesh position={[0, 1.3, 0.25]} castShadow>
          <boxGeometry args={[0.56, 0.24, 0.16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.3} roughness={0.35} flatShading />
        </mesh>
        {[-0.12, 0.12].map((x) => (
          <mesh key={x} position={[x, 1.3, 0.335]}>
            <boxGeometry args={[0.11, 0.06, 0.02]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={2.6} />
          </mesh>
        ))}

        {/* accessory */}
        {def.accessory === 'antenna' && (
          <group position={[0, 1.58, 0]}>
            <mesh position={[0, 0.17, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.34, 6]} />
              <meshStandardMaterial color="#cbd5e1" flatShading />
            </mesh>
            <mesh position={[0, 0.38, 0]}>
              <icosahedronGeometry args={[0.07, 0]} />
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={2.4} />
            </mesh>
          </group>
        )}
        {def.accessory === 'goggles' && (
          <group position={[0, 1.52, 0.2]}>
            {[-0.15, 0.15].map((x) => (
              <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 0.08, 8]} />
                <meshStandardMaterial color="#e9d5ff" emissive={c} emissiveIntensity={0.8} flatShading />
              </mesh>
            ))}
            <mesh position={[0, 0, -0.04]}>
              <boxGeometry args={[0.6, 0.05, 0.05]} />
              <meshStandardMaterial color="#312e81" flatShading />
            </mesh>
          </group>
        )}
        {def.accessory === 'headset' && (
          <group position={[0, 1.28, 0]}>
            <mesh>
              <torusGeometry args={[0.34, 0.03, 6, 14, Math.PI]} />
              <meshStandardMaterial color="#1f2937" flatShading />
            </mesh>
            {[-0.35, 0.35].map((x) => (
              <mesh key={x} position={[x, 0, 0]}>
                <boxGeometry args={[0.1, 0.22, 0.2]} />
                <meshStandardMaterial color="#111827" flatShading />
              </mesh>
            ))}
            <mesh position={[0.3, -0.1, 0.22]}>
              <boxGeometry args={[0.04, 0.04, 0.2]} />
              <meshStandardMaterial color="#111827" flatShading />
            </mesh>
          </group>
        )}
        {def.accessory === 'cap' && (
          <group position={[0, 1.6, 0]}>
            <mesh>
              <cylinderGeometry args={[0.28, 0.32, 0.14, 8]} />
              <meshStandardMaterial color="#065f46" flatShading />
            </mesh>
            <mesh position={[0, -0.04, 0.3]}>
              <boxGeometry args={[0.42, 0.04, 0.24]} />
              <meshStandardMaterial color="#047857" flatShading />
            </mesh>
          </group>
        )}

        {/* arms */}
        {([[-0.42, armL], [0.42, armR]] as const).map(([x, ref], i) => (
          <group key={i} ref={ref} position={[x, 1.3, 0]}>
            <mesh position={[0, -0.26, 0]} castShadow>
              <capsuleGeometry args={[0.09, 0.3, 3, 8]} />
              <meshStandardMaterial color={c} flatShading />
            </mesh>
            <mesh position={[0, -0.52, 0]}>
              <sphereGeometry args={[0.1, 8, 6]} />
              <meshStandardMaterial color="#f1f5f9" flatShading />
            </mesh>
            {i === 1 && (
              <>
                <mesh ref={cup} position={[0, -0.58, 0.1]} visible={false}>
                  <cylinderGeometry args={[0.07, 0.055, 0.13, 8]} />
                  <meshStandardMaterial color="#f8fafc" flatShading />
                </mesh>
                <mesh ref={orb} position={[0, -0.62, 0.14]} visible={false}>
                  <icosahedronGeometry args={[0.13, 0]} />
                  <meshStandardMaterial color={c} emissive={c} emissiveIntensity={2.6} flatShading />
                </mesh>
              </>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}
