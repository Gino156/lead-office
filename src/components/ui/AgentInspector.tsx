import { useEffect, useRef } from 'react';
import { Crosshair, X } from 'lucide-react';
import { AGENT_IDS, AGENTS, VIS_LABEL } from '../../data/simulation';
import { useLeadSimulation } from '../../hooks/useLeadSimulation';

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-xl bg-white/5 px-3 py-2">
      <div className="text-lg font-semibold tabular-nums">
        {value}
        {unit && <span className="ml-0.5 text-sm font-normal text-white/60">{unit}</span>}
      </div>
      <div className="text-xs text-white/60">{label}</div>
    </div>
  );
}

export default function AgentInspector() {
  const { selected, agents, actions } = useLeadSimulation();
  const termRef = useRef<HTMLDivElement>(null);
  const view = selected ? agents[selected] : null;

  useEffect(() => {
    if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight;
  }, [view?.terminal.length, selected]);

  const def = selected ? AGENTS[selected] : null;
  return (
    <aside
      aria-label="Agent inspector"
      className={`pointer-events-none absolute right-3 top-28 w-[22rem] max-w-[calc(100vw-1.5rem)] transition-transform duration-300 sm:top-24 ${
        selected ? 'translate-x-0' : 'translate-x-[110%]'
      }`}
    >
      {def && view && (
        <div className="glass pointer-events-auto flex max-h-[calc(100vh-14rem)] flex-col overflow-hidden rounded-2xl">
          <div className="flex items-start gap-3 p-4 pb-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg font-bold text-slate-900" style={{ background: def.color }}>
              {def.name[0]}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-base font-semibold">{def.name}</div>
              <div className="text-sm text-white/70">{def.role}</div>
              <div className="text-xs text-white/50">{def.index}</div>
            </div>
            <button
              onClick={() => actions.selectAgent(null)}
              aria-label="Close inspector"
              className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex gap-1.5 px-4 pb-3">
            {AGENT_IDS.map((id) => (
              <button
                key={id}
                onClick={() => actions.selectAgent(id)}
                aria-pressed={id === selected}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 ${
                  id === selected ? 'text-slate-900' : 'bg-white/10 text-white/80 hover:bg-white/20'
                }`}
                style={id === selected ? { background: AGENTS[id].color } : undefined}
              >
                {AGENTS[id].name}
              </button>
            ))}
          </div>

          <div className="scroll-thin min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">
            <section className="rounded-xl bg-white/5 p-3">
              <div className="flex items-center gap-2 text-xs text-white/60">
                <Crosshair className="h-3.5 w-3.5" aria-hidden />
                Current task
                <span className="ml-auto rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-900" style={{ background: def.color }}>
                  {VIS_LABEL[view.vis]}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-snug">{view.task}</p>
            </section>

            <section>
              <div className="mb-1.5 text-xs text-white/60">Live terminal</div>
              <div
                ref={termRef}
                className="scroll-thin h-44 overflow-y-auto rounded-xl bg-black/50 p-3 font-mono text-[12px] leading-relaxed"
              >
                {view.terminal.map((l, i) => (
                  <div
                    key={`${i}-${l.slice(0, 12)}`}
                    className={`break-words ${l.startsWith('$') ? 'text-emerald-300' : l.startsWith('#') ? 'text-white/40' : 'text-cyan-100/90'}`}
                  >
                    {l}
                  </div>
                ))}
                <span className="caret text-emerald-300">▍</span>
              </div>
            </section>

            <section>
              <div className="mb-1.5 text-xs text-white/60">Efficiency</div>
              <div className="grid grid-cols-2 gap-2">
                <Metric label="Tasks completed" value={String(view.tasksDone)} />
                <Metric label="Throughput" value={view.throughput.toFixed(1)} unit="/min" />
                <Metric label="Accuracy" value={view.accuracy.toFixed(1)} unit="%" />
                <Metric label="Avg cycle" value={view.avgCycle ? view.avgCycle.toFixed(0) : '–'} unit={view.avgCycle ? 's' : ''} />
              </div>
            </section>
          </div>
        </div>
      )}
    </aside>
  );
}
