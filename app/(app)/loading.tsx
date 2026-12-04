export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-7 w-48 rounded-md bg-slate-200/70" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-36 rounded-xl bg-slate-200/60" />
        <div className="h-36 rounded-xl bg-slate-200/60" />
      </div>
      <div className="h-28 rounded-xl bg-slate-200/50" />
    </div>
  );
}
