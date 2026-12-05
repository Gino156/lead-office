import { Zap } from 'lucide-react';
import { useLeadSimulation } from '../../hooks/useLeadSimulation';

export default function SurgeBanner() {
  const { surgeLeft } = useLeadSimulation();
  if (surgeLeft <= 0) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[6.75rem] flex justify-center px-3 sm:top-[5.25rem]">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-gradient-to-r from-amber-300 to-orange-500 px-4 py-1.5 text-sm font-semibold text-slate-900 shadow-lg">
        <Zap className="h-4 w-4" aria-hidden />
        Lead surge running
        <span className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-900/20">
          <span className="block h-full rounded-full bg-slate-900/70" style={{ width: `${Math.max(0, (surgeLeft / 15) * 100)}%` }} />
        </span>
        <span className="tabular-nums">{Math.ceil(surgeLeft)}s</span>
      </div>
    </div>
  );
}
