import { ConductorStripe } from "./conductor-stripe";

/**
 * Reading progress as the brand's T568B conductor stripe, pinned to the top of
 * the viewport and constrained to match the global layout width (`max-w-3xl` on
 * centered Blog pages, full docs shell width when `wide` is true).
 */
export function ReadingStripe({ wide = false }: { wide?: boolean } = {}) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-70 ${
        wide ? "" : "px-2"
      }`}
    >
      <div
        className={`mx-auto w-full ${wide ? "max-w-[90rem]" : "max-w-3xl"}`}
      >
        <ConductorStripe className="reading-stripe h-[3px] w-full" />
      </div>
    </div>
  );
}
