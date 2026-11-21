import { ConductorStripe } from "./conductor-stripe";

/**
 * Reading progress as the brand's conductor stripe: a 3px T568B strip pinned to the top of the
 * viewport that fills left to right as the page scrolls, pin by pin. Pure CSS (a scroll-driven
 * animation, `.reading-stripe` in globals.css), so it costs no script; browsers without
 * scroll-driven animations simply don't show it.
 *
 * @returns The stripe; render it once on a blog post or lab guide.
 */
export function ReadingStripe() {
  return <ConductorStripe className="reading-stripe h-[3px]" />;
}
