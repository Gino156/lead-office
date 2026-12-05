export default function BrandChip() {
  return (
    <div className="pointer-events-none absolute left-3 top-3 hidden xl:block">
      <div className="glass pointer-events-auto flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </span>
        <div className="leading-tight">
          <div className="text-sm font-semibold">Lead Office</div>
          <div className="text-xs text-white/60">4 AI agents on shift</div>
        </div>
      </div>
    </div>
  );
}
