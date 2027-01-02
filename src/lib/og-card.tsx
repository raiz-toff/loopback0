import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pixelTextSvg } from "./pixel-text";

// Share card (1200 x 630) on zero-chroma #0A0A0A ground with the T568A
// folded-ribbon RN mark, block lettering, hairline rule, one line of plain
// text, and a 6px T568B conductor bar along the bottom edge.

const GROUND = "#0A0A0A";
const INK = "#FAFAFA";
const MUTED = "#A1A1A1";
const CREAM = "#F3F1EA";

const svgUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

let mark: string | undefined;
function markUri(): string {
  mark ??= svgUri(readFileSync(join(process.cwd(), "public/logo.svg"), "utf8"));
  return mark;
}

const PINS: [string, boolean][] = [
  ["#D9711F", true],
  ["#D9711F", false],
  ["#2E7D46", true],
  ["#2B5799", false],
  ["#2B5799", true],
  ["#2E7D46", false],
  ["#63452E", true],
  ["#63452E", false],
];

function stripeUri(): string {
  const parts = PINS.map(([color, striped], i) => {
    const x = i * 150;
    if (!striped) return `<rect x="${x}" width="150" height="6" fill="${color}"/>`;
    const bands = [0, 1, 2].map((b) => `<rect x="${x + b * 51}" width="34" height="6" fill="${color}"/>`).join("");
    return `<rect x="${x}" width="150" height="6" fill="${CREAM}"/>${bands}`;
  }).join("");
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 6">${parts}</svg>`);
}

const MAX_LINE = 150;

/**
 * Builds the 1200x630 share card.
 *
 * @param name - Short section or project name in block lettering.
 * @param line - One-line title or description under the rule.
 * @returns JSX for `new ImageResponse(..., { width: 1200, height: 630 })`.
 */
export function ogCard({ name, line }: { name: string; line?: string | null }) {
  const letters = Math.max(1, name.length);
  const nameWidth = Math.min(690, letters * 114);
  const nameHeight = Math.round((nameWidth * 70) / (letters * 60 - 10));
  const text = line && line.length > MAX_LINE ? `${line.slice(0, MAX_LINE - 1).trimEnd()}…` : line;
  const fontSize = !text ? 0 : text.length <= 48 ? 44 : text.length <= 90 ? 36 : 28;

  return (
    <div style={{ display: "flex", width: "100%", height: "100%", background: GROUND, position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", width: "100%", height: 624, padding: "0 84px" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={markUri()} width={300} height={187} />
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 56, width: 676 }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={svgUri(pixelTextSvg(name, INK))} width={nameWidth} height={nameHeight} />
          <div style={{ display: "flex", width: 480, height: 1, background: "rgba(255,255,255,0.14)", margin: "28px 0 24px" }} />
          {text ? (
            <div style={{ display: "flex", fontSize, lineHeight: 1.24, color: MUTED, letterSpacing: "-0.01em" }}>{text}</div>
          ) : null}
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={stripeUri()} width={1200} height={6} style={{ position: "absolute", left: 0, bottom: 0 }} />
    </div>
  );
}
