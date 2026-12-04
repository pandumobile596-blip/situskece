import Link from "next/link";
import { ArrowRight, Clock3, Coins, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function OfferwallCard({
  id,
  name,
  blurb,
  categories,
  typicalTime,
  typicalReward,
  ready,
  active,
  cat,
}: {
  id: string;
  name: string;
  blurb: string;
  categories: string[];
  typicalTime: string;
  typicalReward: string;
  ready: boolean;
  active: boolean;
  cat: string;
}) {
  return (
    <article
      className={cn(
        "flex flex-col rounded-xl border border-border bg-card p-5 transition-colors",
        active && "border-slate-900 ring-1 ring-slate-900",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{name}</h3>
          <p className="mt-0.5 text-xs capitalize text-muted-foreground">{categories.join(" · ")}</p>
        </div>
        {ready ? (
          <Badge variant="money">Ready</Badge>
        ) : (
          <Badge variant="neutral">
            <Settings2 aria-hidden /> Setup needed
          </Badge>
        )}
      </div>

      <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{blurb}</p>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-muted px-3 py-2">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock3 className="size-3" aria-hidden /> Typical time
          </dt>
          <dd className="num mt-0.5 font-medium">{typicalTime}</dd>
        </div>
        <div className="rounded-lg bg-muted px-3 py-2">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <Coins className="size-3" aria-hidden /> Reward
          </dt>
          <dd className="num mt-0.5 font-medium text-money-strong">{typicalReward}</dd>
        </div>
      </dl>

      <Button asChild variant={active ? "default" : "outline"} className="mt-4 w-full">
        <Link href={active ? `/earn?cat=${cat}` : `/earn?cat=${cat}&wall=${id}#wall`} scroll={!active}>
          {active ? "Close" : ready ? "Open tasks" : "View setup"} {!active && <ArrowRight />}
        </Link>
      </Button>
    </article>
  );
}
