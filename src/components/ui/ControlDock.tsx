import { FastForward, LayoutDashboard, LayoutGrid, Crosshair, Pause, Play, Zap } from 'lucide-react';
import { AGENTS, NICHE_LIST, type NicheId } from '../../data/simulation';
import { useLeadSimulation } from '../../hooks/useLeadSimulation';

export default function ControlDock() {
  const { speed, niche, surgeLeft, focus, selected, actions } = useLeadSimulation();
  const surging = surgeLeft > 0;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
      <div className="glass pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl p-2">
        {/* simulation speed */}
        <div role="group" aria-label="Simulation speed" className="flex rounded-xl bg-white/5 p-0.5">
          <button className="btn-seg" aria-pressed={speed === 1} onClick={() => actions.setSpeed(1)}>
            <Play className="h-4 w-4" aria-hidden /> 1x live
          </button>
          <button className="btn-seg" aria-pressed={speed === 3} onClick={() => actions.setSpeed(3)}>
            <FastForward className="h-4 w-4" aria-hidden /> 3x
          </button>
          <button className="btn-seg" aria-pressed={speed === 0} onClick={() => actions.setSpeed(0)}>
            <Pause className="h-4 w-4" aria-hidden /> Pause
          </button>
        </div>

        {/* surge */}
        <button
          onClick={actions.triggerSurge}
          disabled={surging}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-orange-500 px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-lg transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-70"
        >
          <Zap className="h-4 w-4" aria-hidden />
          {surging ? `Surge running ${Math.ceil(surgeLeft)}s` : 'Simulate lead surge'}
        </button>

        {/* niche */}
        <label className="flex items-center gap-2 text-sm text-white/70">
          Niche
          <select
            value={niche}
            onChange={(e) => actions.setNiche(e.target.value as NicheId)}
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-medium text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70"
          >
            {NICHE_LIST.map((n) => (
              <option key={n.id} value={n.id} className="text-slate-900">{n.label}</option>
            ))}
          </select>
        </label>

        {/* camera presets */}
        <div role="group" aria-label="Camera" className="flex rounded-xl bg-white/5 p-0.5">
          <button className="btn-seg" aria-pressed={focus.mode === 'overview'} onClick={() => actions.focusPreset('overview')}>
            <LayoutGrid className="h-4 w-4" aria-hidden /> Overview
          </button>
          <button className="btn-seg" aria-pressed={focus.mode === 'follow'} onClick={actions.cycleFollow}>
            <Crosshair className="h-4 w-4" aria-hidden />
            {focus.mode === 'follow' && selected ? `Following ${AGENTS[selected].name}` : 'Follow agent'}
          </button>
          <button className="btn-seg" aria-pressed={focus.mode === 'pipeline'} onClick={() => actions.focusPreset('pipeline')}>
            <LayoutDashboard className="h-4 w-4" aria-hidden /> Pipeline board
          </button>
        </div>
      </div>
    </div>
  );
}
