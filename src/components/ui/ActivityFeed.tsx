import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { AGENTS } from '../../data/simulation';
import { useLeadSimulation } from '../../hooks/useLeadSimulation';

export default function ActivityFeed() {
  const { feed, feedOpen, actions } = useLeadSimulation();
  return (
    <div className="pointer-events-none absolute bottom-[8.5rem] left-3 w-[min(22rem,calc(100vw-1.5rem))] md:bottom-[5.75rem]">
      <div className="glass pointer-events-auto overflow-hidden rounded-2xl">
        <button
          onClick={actions.toggleFeed}
          aria-expanded={feedOpen}
          className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm font-medium hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70"
        >
          <Activity className="h-4 w-4 text-emerald-300" aria-hidden />
          Activity
          <span className="ml-auto text-white/60">{feed.length}</span>
          {feedOpen ? <ChevronDown className="h-4 w-4" aria-hidden /> : <ChevronUp className="h-4 w-4" aria-hidden />}
        </button>
        {feedOpen && (
          <ul className="scroll-thin max-h-56 space-y-2 overflow-y-auto border-t border-white/10 px-3.5 py-2.5">
            {feed.slice(0, 10).map((f) => (
              <li key={f.id} className="flex gap-2 text-[13px] leading-snug">
                <span
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                  style={{ background: f.agent === 'system' ? '#94a3b8' : AGENTS[f.agent].color }}
                />
                <span>
                  <span className="tabular-nums text-white/50">[{f.time}]</span>{' '}
                  <span className="text-white/90">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
