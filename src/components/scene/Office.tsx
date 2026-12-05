import { useState, type ReactNode } from 'react';
import { Html } from '@react-three/drei';
import {
  Box, CoffeeStation, GlassPartition, KanbanWall, Plant, RevenueBoard, Rug, ServerRack, Sofa,
  WallWindow, Whiteboard, Workstation,
} from './Furniture';
import { AGENTS, STATIONS, type StationId } from '../../data/simulation';
import { engine, useLeadSimulation } from '../../hooks/useLeadSimulation';

/** Clickable station: hover shows a label, click flies the camera to it. */
function Station({ id, children }: { id: StationId; children: ReactNode }) {
  const [hover, setHover] = useState(false);
  const st = STATIONS[id];
  return (
    <group
      onClick={(e) => { e.stopPropagation(); engine.actions.focusStation(id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = 'auto'; }}
    >
      {children}
      {hover && (
        <Html position={[st.x, 2.9, Math.min(st.z, st.z - 0.8)]} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-full bg-slate-900/85 px-3 py-1 text-xs font-medium text-white shadow-lg">
            {st.label}
          </div>
        </Html>
      )}
    </group>
  );
}

const PLANKS = ['#e2b67c', '#d9a96b', '#e8c08a'];

export default function Office() {
  const { kpis, lastScore, lastCompany, bookedDays } = useLeadSimulation();
  return (
    <group>
      {/* ground, plinth, floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.72, 0]} receiveShadow>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#8fbfd6" />
      </mesh>
      <Box size={[21.2, 0.7, 15.2]} position={[0, -0.37, 0]} color="#9a6b4a" />
      <Box size={[21.4, 0.1, 15.4]} position={[0, -0.05, 0]} color="#6f4a33" />
      {Array.from({ length: 14 }).map((_, i) => (
        <Box key={i} size={[20, 0.12, 0.97]} position={[0, -0.06, -6.5 + i]} color={PLANKS[(i * 7) % 3]} cast={false} />
      ))}

      {/* cutaway walls (back + left) */}
      <Box size={[20.8, 4.4, 0.4]} position={[0, 2.2, -7.2]} color="#f6e7d3" />
      <Box size={[20.8, 0.12, 0.44]} position={[0, 4.42, -7.2]} color="#7a5642" />
      <Box size={[20.4, 0.3, 0.1]} position={[0, 0.15, -6.97]} color="#c98f5c" cast={false} />
      <Box size={[0.4, 4.4, 14.4]} position={[-10.2, 2.2, 0]} color="#f2dfc6" />
      <Box size={[0.44, 0.12, 14.4]} position={[-10.2, 4.42, 0]} color="#7a5642" />
      <Box size={[0.1, 0.3, 14.0]} position={[-9.97, 0.15, 0]} color="#c98f5c" cast={false} />
      <WallWindow position={[-4.2, 2.7, -6.93]} />
      <WallWindow position={[-9.93, 2.7, -3.2]} rotationY={Math.PI / 2} width={2} />
      <WallWindow position={[-9.93, 2.7, 4.6]} rotationY={Math.PI / 2} width={2} />

      {/* Scout: server rack terminal */}
      <Station id="server">
        <Rug position={[-7, -4.6]} size={[3.6, 2.2]} color="#9ad7e4" />
        <ServerRack position={[-8.5, 0, -6.35]} />
        <ServerRack position={[-7.4, 0, -6.35]} />
        <ServerRack position={[-6.3, 0, -6.35]} />
      </Station>

      {/* analyst desk (handoff point) */}
      <Station id="analyst">
        <Rug position={[-3, -2.9]} size={[3.0, 2.2]} color="#b7e3ee" />
        <Workstation position={[-3, 0, -3.5]} stationId="analyst" accent={AGENTS.scout.color} />
      </Station>

      {/* Nova: dual-monitor research desk */}
      <Station id="research">
        <Rug position={[2, -2.9]} size={[3.8, 2.4]} color="#cdbdf5" />
        <Workstation position={[2, 0, -3.5]} width={2.8} monitors={2} stationId="research" accent={AGENTS.nova.color} />
      </Station>

      {/* Nova: scoring whiteboard */}
      <Station id="whiteboard">
        <Rug position={[5.6, -5.6]} size={[3.2, 1.8]} color="#e4d9fb" />
        <Whiteboard position={[5.6, 2.3, -6.88]} score={lastScore} company={lastCompany} />
      </Station>

      {/* Blaze: comms pod + coffee */}
      <Station id="comms">
        <Rug position={[-6, 2.6]} size={[3.4, 2.8]} color="#f7d58a" />
        <Workstation position={[-6, 0, 2.0]} width={2.6} monitors={2} stationId="comms" accent={AGENTS.blaze.color} />
      </Station>
      <Station id="coffee">
        <CoffeeStation position={[-9.35, 0, 2.5]} />
      </Station>

      {/* Ace: inbox desk + revenue board */}
      <Station id="inbox">
        <Rug position={[8.4, 2.6]} size={[3.2, 2.8]} color="#a9e5c9" />
        <Workstation position={[8.4, 0, 2.0]} width={2.4} stationId="inbox" accent={AGENTS.ace.color} />
      </Station>
      <Station id="revenue">
        <Rug position={[8.6, -5.4]} size={[2.6, 1.8]} color="#c4eedb" />
        <RevenueBoard position={[8.6, 2.45, -6.9]} kpis={kpis} bookedDays={bookedDays} />
      </Station>

      {/* big wall screen */}
      <KanbanWall position={[0, 2.5, -6.9]} kpis={kpis} />

      {/* glass + lounge + plants */}
      <GlassPartition position={[-2.7, 0, 3.0]} length={4} rotationY={Math.PI / 2} />
      <GlassPartition position={[6.4, 0, 3.0]} length={3.6} rotationY={Math.PI / 2} />
      <Rug position={[0.8, 5.2]} size={[4.2, 2.8]} color="#cfe3f5" />
      <Sofa position={[0.8, 0, 4.7]} />
      <Box size={[1.2, 0.4, 0.7]} position={[0.8, 0.2, 6.0]} color="#d9a96b" />
      <Plant position={[-9.3, 0, -3.4]} />
      <Plant position={[9.7, 0, -4.2]} scale={1.1} />
      <Plant position={[-1.3, 0, 1.9]} scale={0.9} />
      <Plant position={[9.5, 0, 6.0]} />
      <Plant position={[-9.3, 0, 6.2]} scale={1.1} />
      <Plant position={[3.2, 0, 6.2]} scale={0.85} />
    </group>
  );
}
