import type React from "react";

/**
 * Rajkumar's two-tier T568A folded-ribbon brand mark (IndexOfRajkumar/ui/brand-mark.md):
 * - `variant="full"` (>= 24px, default): 858x534 8-pin T568A folded-ribbon RN.
 * - `variant="small"` (< 24px): 16x16 integer-pixel-snapped T568A folded single R.
 */
export default function RNMark({
  variant = "full",
  ...props
}: React.ComponentProps<"svg"> & { variant?: "full" | "small" }) {
  if (variant === "small") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 16 16"
        aria-hidden
        suppressHydrationWarning
        {...props}
      >
        <g>
          <polygon points="11,1 12,2 12,10 11,11" fill="#ec741f" className="dark:fill-[#f07e26]" />
          <polygon points="11,9 12,9.5 11,11" fill="#c45614" className="dark:fill-[#cc5c16]" />
          <polygon points="12,2 13,3 13,9 12,10" fill="#f3f1ea" className="dark:fill-[#f4f4f5]" />
          <polygon points="13,3 14,4 14,8 13,9" fill="#f58322" className="dark:fill-[#ff9438]" />
        </g>
        <g>
          <polygon points="8.4,7 11,7 11,11" fill="#163c72" className="dark:fill-[#1f4c8f]" />
        </g>
        <g>
          <polygon points="6,9.4 6.8,8.6 11.6,15 10.2,15" fill="#21559a" className="dark:fill-[#3573c7]" />
          <polygon points="6.8,8.6 7.6,7.8 13,15 11.6,15" fill="#f3f1ea" className="dark:fill-[#f4f4f5]" />
          <polygon points="7.6,7.8 8.4,7 14.4,15 13,15" fill="#275fa8" className="dark:fill-[#4989e0]" />
        </g>
        <g>
          <rect x="2" y="4" width="1" height="11" fill="#249145" className="dark:fill-[#2ea855]" />
          <rect x="3" y="4" width="1" height="11" fill="#f3f1ea" className="dark:fill-[#f4f4f5]" />
          <rect x="3" y="4" width="1" height="1" fill="#dfddd4" className="dark:fill-[#d4d4d8]" />
          <rect x="4" y="4" width="1" height="11" fill="#33ad58" className="dark:fill-[#42c46b]" />
          <polygon points="4,4 5,4 5,5.5 4,6.2" fill="#13642e" className="dark:fill-[#197838]" />
        </g>
        <g>
          <polygon points="2,4 5,1 11,1 11,4" fill="#249145" className="dark:fill-[#2ea855]" />
          <polygon points="2,4 5,1 11,1" fill="#33ad58" className="dark:fill-[#42c46b]" />
          <polygon points="10,4 11,1 11,4" fill="#13642e" className="dark:fill-[#197838]" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 858 534"
      aria-hidden
      suppressHydrationWarning
      {...props}
    >
      <g>
        <polygon points="542,40 714,322 715,324 715,388 541,106 541,42" fill="#613E26" />
        <polygon points="541,154 715,436 715,492 714,494 542,212 541,210" fill="#4F311D" />
        <polygon points="541,105 715,387 715,437 541,155" fill="#F3F1EA" />
        <polygon points="542,40 562,72.8 562,244.8 542,212" fill="#2A170B" fillOpacity="0.22" />
        <polygon points="694,289.2 714,322 714,494 694,461.2" fill="#2A170B" fillOpacity="0.22" />
      </g>
      <g>
        <polygon points="348,390 387,390 438,494" fill="#CE5B14" />
        <polygon points="386,390 542,390 438,494" fill="#E76E1D" />
        <polygon points="438,40 542,40 542,390 438,390" fill="#EA721C" />
        <polygon points="438,40 542,40 438,362" fill="#F58322" />
        <polygon points="438,362 542,390 438,390" fill="#D96218" />
      </g>
      <g>
        <polygon points="714,40 818,40 763,283" fill="#7E5539" />
        <polygon points="714,40 763,282 714,494" fill="#6A452D" />
        <polygon points="818,40 818,494 761,282" fill="#5C3B24" />
        <polygon points="714,494 762,281 818,494" fill="#4D301C" />
      </g>
      <g>
        <polygon points="303,40 337.5,74.5 337.5,297.5 303,332" fill="#EC741F" />
        <polygon points="303,282 337.5,297.5 303,332" fill="#C45614" />
        <polygon points="364.5,101.5 399,136 399,236 364.5,270.5" fill="#F58322" />
        <polygon points="337,74 365,102 365,270 337,298" fill="#F3F1EA" />
      </g>
      <g>
        <polygon points="218,230 303,230 303,286" fill="#23579B" />
        <polygon points="218,230 303,285 303,332" fill="#163C72" />
      </g>
      <g>
        <polygon points="168,326 187.4,288.8 358.2,494 308,494" fill="#21559A" />
        <polygon points="198.6,267.2 218,230 438,494 387.8,494" fill="#275FA8" />
        <polygon points="198.6,267.2 218,230 243,260" fill="#1B4783" />
        <polygon points="187,289.52 199,266.48 388.6,494 357.4,494" fill="#F3F1EA" />
      </g>
      <g>
        <polygon points="40,144 78.5,143 78.5,494 40,494" fill="#249145" />
        <polygon points="40,447 78.5,367 78.5,494 40,494" fill="#30A853" />
        <polygon points="105.5,143 144,143 144,494 105.5,494" fill="#289B4B" />
        <polygon points="105.5,143 144,185 105.5,212" fill="#1D7F3B" />
        <polygon points="105.5,143 144,143 144,185" fill="#13642E" />
        <polygon points="78,143 106,143 106,494 78,494" fill="#F3F1EA" />
        <polygon points="78,143 106,143 106,156 78,164" fill="#DFDDD4" />
      </g>
      <g>
        <polygon points="40,144 144,40 303,40 303,144" fill="#1E853F" />
        <polygon points="40,144 144,40 303,40" fill="#33AD58" />
        <polygon points="272,144 303,40 303,144" fill="#125E2C" />
      </g>
    </svg>
  );
}
