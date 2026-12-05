import { useEffect, useMemo, useRef } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { AssetWrapper } from '../scene/AssetWrapper';
import LowPolyBot from './LowPolyBot';
import { CHARACTER_MODELS, CHARACTER_TUNING } from '../../data/assets';
import { AGENTS, type AgentId, type VisualState } from '../../data/simulation';
import { engine } from '../../hooks/useLeadSimulation';

/** Which animation clip names (regex, case-insensitive) to use for each state. Tweak per asset pack. */
const CLIP_MATCH: Record<VisualState, RegExp[]> = {
  walk: [/walk/i, /run/i],
  idle: [/idle/i, /stand/i],
  type: [/type/i, /work/i, /interact/i, /use/i],
  handoff: [/give/i, /interact/i, /wave/i, /throw/i, /pick/i],
  celebrate: [/cheer/i, /dance/i, /victory/i, /jump/i, /wave/i],
  coffee: [/drink/i, /interact/i, /pick/i, /use/i],
  point: [/point/i, /interact/i, /wave/i, /use/i],
};

function GLTFCharacter({ url, getVis }: { url: string; getVis: () => VisualState }) {
  const { scene, animations } = useGLTF(url);
  const clone = useMemo(() => {
    const c = cloneSkinned(scene);
    c.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return c;
  }, [scene]);
  const ref = useRef<THREE.Group>(null);
  const { actions, names } = useAnimations(animations, ref);
  const current = useRef<string>('');

  const pickClip = (vis: VisualState): string | undefined => {
    for (const rx of [...CLIP_MATCH[vis], ...CLIP_MATCH.idle]) {
      const hit = names.find((n) => rx.test(n));
      if (hit) return hit;
    }
    return names[0];
  };

  useEffect(() => () => { Object.values(actions).forEach((a) => a?.stop()); }, [actions]);

  useFrame(() => {
    const vis = getVis();
    if (vis === (current.current as VisualState)) return;
    current.current = vis;
    const next = pickClip(vis);
    Object.entries(actions).forEach(([n, a]) => { if (n !== next) a?.fadeOut(0.2); });
    if (next) actions[next]?.reset().fadeIn(0.2).play();
  });

  return (
    <group ref={ref}>
      <primitive object={clone} />
    </group>
  );
}

/** Procedural low-poly bot by default; a KayKit/Kenney .glb when CHARACTER_MODELS[id] is set. */
export default function CharacterAsset({ id }: { id: AgentId }) {
  const rt = engine.runtimes[id];
  const getVis = () => rt.vis;
  return (
    <AssetWrapper
      modelUrl={CHARACTER_MODELS[id]}
      modelScale={CHARACTER_TUNING.scale}
      modelRotationY={CHARACTER_TUNING.rotationY}
      position={[0, CHARACTER_TUNING.yOffset, 0]}
      fallback={<LowPolyBot def={AGENTS[id]} getVis={getVis} />}
      renderModel={(url) => <GLTFCharacter url={url} getVis={getVis} />}
    />
  );
}
