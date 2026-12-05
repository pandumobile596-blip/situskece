import { ClipboardList, Gamepad2, Smartphone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ArtKind = "surveys" | "games" | "apps";

/** Monochrome: each kind gets its own shade and icon, so cards are told apart without colour. */
export const ART: Record<ArtKind, { from: string; to: string; Icon: LucideIcon; label: string }> = {
  surveys: { from: "#3A3A3F", to: "#141416", Icon: ClipboardList, label: "Surveys" },
  games: { from: "#58585E", to: "#202023", Icon: Gamepad2, label: "Games" },
  apps: { from: "#2B2B2F", to: "#0C0C0D", Icon: Smartphone, label: "Apps" },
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
      <span className="absolute -right-8 -top-8 size-32 rounded-full border-[14px] border-white/[0.07]" />
      <span className="absolute -bottom-10 -left-6 size-28 rounded-full bg-white/[0.06]" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span
          className={cn(
            "flex rotate-[-6deg] items-center justify-center bg-white shadow-lg shadow-black/40",
            compact ? "size-10 rounded-xl" : "size-16 rounded-2xl",
          )}
        >
          <Icon className={compact ? "size-5" : "size-8"} style={{ color: "#0B0B0C" }} strokeWidth={2.2} />
        </span>
      </span>
    </div>
  );
}
