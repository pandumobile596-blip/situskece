import { ArrowRight } from "lucide-react";

/** Email box in the hero. Plain GET to /signup so it works before JS loads. */
export function HeroSignup() {
  return (
    <form action="/signup" method="get" className="w-full max-w-md">
      <div className="flex flex-col gap-2 rounded-[1.4rem] border border-border bg-card p-1.5 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.35)] sm:flex-row sm:rounded-full">
        <label htmlFor="hero-email" className="sr-only">
          Email address
        </label>
        <input
          id="hero-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email"
          className="h-12 min-w-0 flex-1 rounded-full bg-transparent px-5 text-base outline-none placeholder:text-slate-400"
        />
        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-mint px-6 text-base font-semibold text-mint-ink transition-colors hover:bg-mint-hover"
        >
          Sign up free <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </form>
  );
}
