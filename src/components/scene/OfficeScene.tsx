import { Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, SSAO } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import Office from './Office';
import CameraRig from './CameraRig';
import DataPackets from './DataPackets';
import Agent from '../agents/Agent';
import { AGENT_IDS } from '../../data/simulation';
import { engine, useLeadSimulation } from '../../hooks/useLeadSimulation';

/** Single place where simulation time advances. */
function SimDriver() {
  useFrame((_, dt) => engine.tick(Math.min(dt, 0.1)));
  return null;
}

function Effects() {
  const { surgeLeft } = useLeadSimulation();
  return (
    <EffectComposer multisampling={4} enableNormalPass>
      <SSAO blendFunction={BlendFunction.MULTIPLY} samples={21} radius={0.07} intensity={16} luminanceInfluence={0.5} bias={0.03} />
      <Bloom mipmapBlur luminanceThreshold={1.1} luminanceSmoothing={0.25} intensity={surgeLeft > 0 ? 0.95 : 0.5} radius={0.7} />
    </EffectComposer>
  );
}

export default function OfficeScene() {
  return (
    <Canvas
      style={{ position: "absolute", inset: 0 }} flat shadows dpr={[1, 2]}
      camera={{ position: [13, 12, 15], fov: 38, near: 0.1, far: 120 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      onPointerMissed={() => { document.body.style.cursor = 'auto'; }}
    >
      <color attach="background" args={['#a9d1e4']} />
      <hemisphereLight args={['#fff3df', '#b7926b', 1.0]} />
      <directionalLight
        position={[-8, 15, 9]} intensity={1.7} castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16}
        shadow-camera-near={1} shadow-camera-far={50}
      />
      <SimDriver />
      <Suspense fallback={null}>
        <Office />
        {AGENT_IDS.map((id) => <Agent key={id} id={id} />)}
        <DataPackets />
      </Suspense>
      <CameraRig />
      <Effects />
    </Canvas>
  );
}
