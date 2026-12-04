import Link from "next/link";

/** One partner as a list row: who, what, how long, how much, open. */
export function OfferwallRow({
  id,
  name,
  blurb,
  typicalTime,
  typicalReward,
  tile,
  ready,
}: {
  id: string;
  name: string;
  blurb: string;
  typicalTime: string;
  typicalReward: string;
  tile: { bg: string; fg: string; mark: string };
  ready: boolean;
}) {
  return (
    <li>
      <Link
        href={`/earn?wall=${id}`}
        scroll={false}
        className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-slate-50 sm:px-5"
      >
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
          style={{ background: tile.bg, color: tile.fg }}
          aria-hidden
        >
          {tile.mark}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {name}
            {!ready && <span className="ml-2 text-xs font-normal text-amber-700">Not set up (admin only)</span>}
          </p>
          <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{blurb}</p>
          <p className="num mt-1 text-sm text-slate-500 sm:hidden">
            {typicalTime} · <span className="font-medium text-brand">{typicalReward}</span>
          </p>
        </div>
        <div className="hidden w-36 shrink-0 text-right text-sm sm:block">
          <p className="num font-semibold text-brand">{typicalReward}</p>
          <p className="text-slate-500">{typicalTime}</p>
        </div>
        <span className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium">Open</span>
      </Link>
    </li>
  );
}
