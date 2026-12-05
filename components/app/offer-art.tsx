import { ClipboardList, Gamepad2, Smartphone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ArtKind = "surveys" | "games" | "apps";

/** One colour pair per kind of task, so people learn "purple = surveys" without reading. */
export const ART: Record<ArtKind, { from: string; to: string; Icon: LucideIcon; label: string }> = {
  surveys: { from: "#8A6BFF", to: "#4C36D9", Icon: ClipboardList, label: "Surveys" },
  games: { from: "#FF9A4D", to: "#F2477E", Icon: Gamepad2, label: "Games" },
  apps: { from: "#2BD1B6", to: "#2A7DE1", Icon: Smartphone, label: "Apps" },
};

/** Gradient panel with a big icon. Decorative; the card text carries the meaning. */
export function OfferArt({
  kind,
  className,
  compact = false,
}: {
  kind: ArtKind;
  className?: string;
  /** Smaller icon tile for thumbnails. */
  compact?: boolean;
}) {
  const { from, to, Icon } = ART[kind];
  return (
    <div
      aria-hidden
      className={cn("relative overflow-hidden", className)}
      style={{ background: `linear-gradient(150deg, ${from}, ${to})` }}
    >
      {/* Two soft rings so the panel isn't a flat swatch. */}
      <span className="absolute -right-8 -top-8 size-32 rounded-full border-[14px] border-white/10" />
      <span className="absolute -bottom-10 -left-6 size-28 rounded-full bg-white/10" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span
          className={cn(
            "flex rotate-[-6deg] items-center justify-center bg-white/95 shadow-lg shadow-black/20",
            compact ? "size-10 rounded-xl" : "size-16 rounded-2xl",
          )}
        >
          <Icon className={compact ? "size-5" : "size-8"} style={{ color: to }} strokeWidth={2.2} />
        </span>
      </span>
    </div>
  );
}
