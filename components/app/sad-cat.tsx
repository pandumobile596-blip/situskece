import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The pencil cat from the empty state, crying for real: tears swell at the eyes, run down the
 * cheeks leaving a wet trail, and the cat sobs a little. Pure CSS; motion stops for people who
 * ask their system for reduced motion.
 *
 * Tear positions are percentages of the picture (560x418), measured from the drawing.
 */
const TEARS = [
  // Right eye (the one already tearing in the drawing): steady drip.
  { left: "61.6%", top: "47%", delay: "0s", duration: "2.6s" },
  { left: "60.6%", top: "46.6%", delay: "1.3s", duration: "2.6s" },
  // Left eye: slower, smaller sobs.
  { left: "34.5%", top: "45.6%", delay: "0.7s", duration: "3.4s" },
];

export function SadCat({ className }: { className?: string }) {
  return (
    <div className={cn("relative w-full max-w-[340px] animate-[sob_3.2s_ease-in-out_infinite]", className)}>
      <Image src="/img/sad-cat.webp" alt="A sad cat crying" width={560} height={418} className="w-full" />
      {TEARS.map((t, i) => (
        <span key={i} aria-hidden className="tear-track" style={{ left: t.left, top: t.top }}>
          <span className="tear-trail" style={{ animationDelay: t.delay, animationDuration: t.duration }} />
          <span className="tear-drop" style={{ animationDelay: t.delay, animationDuration: t.duration }} />
        </span>
      ))}
    </div>
  );
}
