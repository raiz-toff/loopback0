"use client";

import type { ReactNode } from "react";
import {
  Mark,
  MarkerText,
  type MarkType,
} from "@/components/kokonutui/marker-text";

const MARK_COLORS: Record<MarkType, string> = {
  highlight: "#D9711F",
  underline: "#2E7D46",
  circle: "#D9711F",
  box: "#2E7D46",
  strike: "#D9711F",
};

const MARK_TOKEN_RE = /\{\{(highlight|underline|circle|box|strike):([^}]+)\}\}/;

/**
 * Renders inline Markdown tokens (**bold**, `code`, [label](href), and
 * {{circle|highlight|underline|box|strike:text}}) safely without
 * dangerouslySetInnerHTML.
 */
function renderInline(text: string): ReactNode[] {
  const pattern =
    /(\{\{(?:highlight|underline|circle|box|strike):[^}]+\}\}|\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(pattern);

  return parts.map((part, i) => {
    const markMatch = part.match(
      /^\{\{(highlight|underline|circle|box|strike):([^}]+)\}\}$/,
    );
    if (markMatch) {
      const type = markMatch[1] as MarkType;
      const label = markMatch[2];
      return (
        <Mark
          key={i}
          type={type}
          color={MARK_COLORS[type]}
          className="font-medium text-foreground"
        >
          {label}
        </Mark>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      const isExternal = /^https?:\/\//.test(href);
      return (
        <a
          key={i}
          href={href}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noreferrer" : undefined}
          onClick={(e) => e.stopPropagation()}
          className="underline decoration-border underline-offset-2 hover:text-foreground"
        >
          {label}
        </a>
      );
    }
    return part;
  });
}

/**
 * Compact Markdown block renderer for roadmap cards and drawer notes.
 * Supports paragraphs, bullet lists (`- ` / `* `), **bold**, `code`, links,
 * and Kokonut UI hand-drawn marks (`{{circle:text}}`, `{{highlight:text}}`, etc.).
 */
export function MiniMarkdown({ content }: { content: string }) {
  const blocks = content.trim().split(/\n\s*\n/);
  const hasMarks = MARK_TOKEN_RE.test(content);

  const body = (
    <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        const isList = lines.every((l) => /^[-*]\s+/.test(l));

        if (isList) {
          return (
            <ul key={bIdx} className="list-disc space-y-0.5 pl-4">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.replace(/^[-*]\s+/, ""))}</li>
              ))}
            </ul>
          );
        }

        return <p key={bIdx}>{renderInline(lines.join(" "))}</p>;
      })}
    </div>
  );

  if (!hasMarks) return body;

  return (
    <MarkerText show gap={200} className="w-full">
      {body}
    </MarkerText>
  );
}
