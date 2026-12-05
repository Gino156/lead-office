import { useRef, type ElementRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { STATIONS } from '../../data/simulation';
import { engine } from '../../hooks/useLeadSimulation';

const OVERVIEW = { pos: new THREE.Vector3(13, 12, 15), tgt: new THREE.Vector3(0, 0.6, 0) };
const PIPELINE = { pos: new THREE.Vector3(1.5, 4.6, 6.2), tgt: new THREE.Vector3(1.5, 2.4, -6.9) };
const FOLLOW_OFFSET = new THREE.Vector3(4.2, 3.6, 5.4);
const STATION_OFFSET = new THREE.Vector3(4.5, 4, 6.5);

/** OrbitControls + smooth fly-to presets (overview, follow agent, pipeline board, station). */
export default function CameraRig() {
  const controls = useRef<ElementRef<typeof OrbitControls>>(null);
  const lastV = useRef(-1);
  const trans = useRef(0);
  const desiredPos = useRef(new THREE.Vector3().copy(OVERVIEW.pos));
  const desiredTgt = useRef(new THREE.Vector3().copy(OVERVIEW.tgt));
  const tmp = useRef(new THREE.Vector3());

  useFrame((state, dt) => {
    const c = controls.current;
    if (!c) return;
    const f = engine.getSnapshot().focus;

    const compute = () => {
      if (f.mode === 'overview') { desiredPos.current.copy(OVERVIEW.pos); desiredTgt.current.copy(OVERVIEW.tgt); }
      else if (f.mode === 'pipeline') { desiredPos.current.copy(PIPELINE.pos); desiredTgt.current.copy(PIPELINE.tgt); }
      else if (f.mode === 'follow' && f.agentId) {
        const rt = engine.runtimes[f.agentId];
        desiredTgt.current.set(rt.x, 1, rt.z);
        desiredPos.current.copy(desiredTgt.current).add(FOLLOW_OFFSET);
      } else if (f.mode === 'station' && f.stationId) {
        const st = STATIONS[f.stationId];
        desiredTgt.current.set(st.x, 1.2, st.z);
        desiredPos.current.copy(desiredTgt.current).add(STATION_OFFSET);
      }
    };

    if (f.v !== lastV.current) {
      lastV.current = f.v;
      trans.current = f.mode === 'free' ? 0 : 1.6;
      compute();
    }

    if (trans.current > 0) {
      trans.current -= dt;
      if (f.mode === 'follow') compute();
      const k = 1 - Math.exp(-4.5 * dt);
      state.camera.position.lerp(desiredPos.current, k);
      c.target.lerp(desiredTgt.current, k);
    } else if (f.mode === 'follow' && f.agentId) {
      const rt = engine.runtimes[f.agentId];
      const delta = tmp.current.set(rt.x, 1, rt.z).sub(c.target).multiplyScalar(1 - Math.exp(-6 * dt));
      c.target.add(delta);
      state.camera.position.add(delta);
    }
    c.update();
  });

  return (
    <OrbitControls
      ref={controls} makeDefault enableDamping dampingFactor={0.08}
      minDistance={4} maxDistance={34} maxPolarAngle={Math.PI / 2.12} target={[0, 0.6, 0]}
    />
  );
}
