/** Email box in the hero. Plain GET to /signup so it works before JS loads. */
export function HeroSignup() {
  return (
    <form action="/signup" method="get" className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
      <label htmlFor="hero-email" className="sr-only">
        Email address
      </label>
      <input
        id="hero-email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@email.com"
        className="h-12 min-w-0 flex-1 rounded-lg border border-slate-300 bg-card px-4 text-base outline-none placeholder:text-slate-400 focus:border-slate-900"
      />
      <button
        type="submit"
        className="h-12 rounded-lg bg-brand px-6 text-base font-medium text-white transition-colors hover:bg-brand-hover"
      >
        Sign up free
      </button>
    </form>
  );
}
