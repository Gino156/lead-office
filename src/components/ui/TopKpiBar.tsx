import { CalendarCheck, Database, DollarSign, Send, ShieldCheck } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import { useLeadSimulation } from '../../hooks/useLeadSimulation';

const ITEMS = [
  { key: 'scraped', label: 'Leads scraped', Icon: Database, color: '#22d3ee' },
  { key: 'qualified', label: 'ICP qualified', Icon: ShieldCheck, color: '#a78bfa' },
  { key: 'sent', label: 'Emails sent', Icon: Send, color: '#fbbf24' },
  { key: 'meetings', label: 'Meetings booked', Icon: CalendarCheck, color: '#34d399' },
  { key: 'pipeline', label: 'Est. pipeline value', Icon: DollarSign, color: '#f8fafc', prefix: '$' },
] as const;

export default function TopKpiBar() {
  const { kpis } = useLeadSimulation();
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
      <div className="glass pointer-events-auto grid w-full max-w-4xl grid-cols-2 gap-y-2 rounded-2xl px-2 py-2 sm:grid-cols-5">
        {ITEMS.map(({ key, label, Icon, color, ...rest }, i) => (
          <div
            key={key}
            className={`flex items-center gap-2.5 px-3 py-1 ${i > 0 ? 'sm:border-l sm:border-white/10' : ''} ${key === 'pipeline' ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <Icon className="h-4 w-4 shrink-0" style={{ color }} aria-hidden />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-lg font-semibold tabular-nums sm:text-xl">
                <AnimatedNumber value={kpis[key]} prefix={'prefix' in rest ? rest.prefix : ''} />
              </div>
              <div className="truncate text-xs text-white/60">{label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
