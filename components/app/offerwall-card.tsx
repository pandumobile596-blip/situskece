import Link from "next/link";
import { Clock3 } from "lucide-react";
import { ART, OfferArt, type ArtKind } from "@/components/app/offer-art";

/** One partner as a tall card: picture, name, what it pays, how long it takes. */
export function OfferwallCard({
  id,
  name,
  tagline,
  typicalTime,
  typicalReward,
  art,
  ready,
}: {
  id: string;
  name: string;
  tagline: string;
  typicalTime: string;
  typicalReward: string;
  art: ArtKind;
  ready: boolean;
}) {
  return (
    <Link
      href={`/earn?wall=${id}`}
      scroll={false}
      className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card transition-transform hover:-translate-y-1"
    >
      <div className="relative">
        <OfferArt kind={art} className="aspect-[4/3] transition-transform duration-300 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 rounded-full bg-black/35 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
          {ART[art].label}
        </span>
        {!ready && (
          <span className="absolute right-3 top-3 rounded-full bg-pending px-2.5 py-1 text-xs font-semibold text-black">
            Admin only · not set up
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="heading text-lg leading-tight">{name}</p>
        <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{tagline}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-4">
          <span className="num whitespace-nowrap rounded-full bg-accent px-3 py-1.5 text-sm font-bold text-accent-ink">{typicalReward}</span>
          <span className="num flex items-center gap-1 whitespace-nowrap text-xs text-muted-foreground">
            <Clock3 className="size-3.5" aria-hidden /> {typicalTime}
          </span>
        </div>
      </div>
    </Link>
  );
}
