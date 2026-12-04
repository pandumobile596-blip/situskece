import Link from "next/link";
import { Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Tile for one partner wall. The whole tile is the link. */
export function OfferwallTile({
  id,
  name,
  tagline,
  typicalTime,
  typicalReward,
  tile,
  ready,
}: {
  id: string;
  name: string;
  tagline: string;
  typicalTime: string;
  typicalReward: string;
  tile: { bg: string; fg: string; mark: string };
  ready: boolean;
}) {
  return (
    <Link
      href={`/earn?wall=${id}`}
      scroll={false}
      className={cn(
        "group flex w-[220px] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-border bg-card transition hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-18px_rgba(15,23,42,0.35)] sm:w-auto",
        !ready && "border-dashed",
      )}
    >
      <div className="relative flex h-32 items-center justify-center" style={{ background: tile.bg, color: tile.fg }}>
        <span className="text-4xl font-black tracking-[-0.04em]">{tile.mark}</span>
        <span className="num absolute bottom-3 left-3 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-mint-ink shadow-sm">
          {typicalReward}
        </span>
        {!ready && (
          <span className="absolute right-3 top-3 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            Admin: setup needed
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="font-bold">{name}</p>
        <p className="text-sm text-slate-500">{tagline}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <Clock3 className="size-3.5" aria-hidden /> {typicalTime}
        </p>
        <span className="mt-4 inline-flex h-9 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold transition-colors group-hover:bg-primary group-hover:text-white">
          {ready ? "Open" : "See setup"}
        </span>
      </div>
    </Link>
  );
}
