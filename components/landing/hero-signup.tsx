/** Email box in the hero. Plain GET to /signup so it works before JS loads. */
export function HeroSignup() {
  return (
    <form
      action="/signup"
      method="get"
      className="flex w-full max-w-md flex-col gap-2 rounded-[1.75rem] bg-white p-1.5 sm:flex-row sm:rounded-full"
    >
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
        className="h-12 min-w-0 flex-1 rounded-full bg-transparent px-5 text-base text-[#0b0b0c] outline-none placeholder:text-[#0b0b0c]/45"
      />
      <button
        type="submit"
        className="h-12 rounded-full bg-[#0b0b0c] px-7 text-base font-semibold text-white transition-opacity hover:opacity-90"
      >
        Sign up free
      </button>
    </form>
  );
}
