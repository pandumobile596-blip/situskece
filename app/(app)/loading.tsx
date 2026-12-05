export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-40 rounded-lg bg-muted" />
      <div className="h-40 rounded-3xl bg-card" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="h-56 rounded-3xl bg-card" />
        <div className="h-56 rounded-3xl bg-card" />
        <div className="hidden h-56 rounded-3xl bg-card sm:block" />
      </div>
    </div>
  );
}
