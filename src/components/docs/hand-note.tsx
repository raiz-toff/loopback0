import fs from 'node:fs';
import path from 'node:path';
import type { CSSProperties } from 'react';

/** What `scripts/notes/import.mjs` writes to `public/notes/<slug>/note.json`. */
interface NoteManifest {
  /** Size of each page in pixels, in page order. */
  pages: { width: number; height: number }[];
  /** True when the import copied a source PDF next to the layers. */
  pdf: boolean;
}

interface HandNoteProps {
  /** Folder name under `public/notes/`, as given to `npm run notes:add`. */
  slug: string;
  /** One sentence that says what the note covers. Screen readers read it in place of the handwriting. */
  alt: string;
}

/**
 * Shows a handwritten note imported with `npm run notes:add`.
 *
 * Each page is three layers: neutral ink as a mask painted in the theme's text colour,
 * and a coloured-ink image for light or for dark mode. The page has no paper of its own,
 * so it sits on the site background in both themes. See `agents/handwritten-notes.md`.
 *
 * Server component: it reads the note's `note.json` from disk at render time.
 *
 * @param props - See {@link HandNoteProps}.
 * @returns One figure with every page of the note, and a PDF link when the note has one.
 * @throws When `public/notes/<slug>/note.json` does not exist or is not valid JSON.
 */
export function HandNote({ slug, alt }: HandNoteProps) {
  const file = path.join(process.cwd(), 'public', 'notes', slug, 'note.json');
  const note = JSON.parse(fs.readFileSync(file, 'utf8')) as NoteManifest;
  const base = `/notes/${slug}`;
  const count = note.pages.length;
  return (
    <figure className="not-prose my-6 flex flex-col gap-4">
      {note.pages.map(({ width, height }, i) => {
        const n = i + 1;
        const ink = `url(${base}/page-${n}-ink.webp)`;
        const mask: CSSProperties = {
          maskImage: ink,
          WebkitMaskImage: ink,
          maskSize: '100% 100%',
          WebkitMaskSize: '100% 100%',
        };
        return (
          <div
            key={n}
            role="img"
            aria-label={count > 1 ? `${alt} Page ${n} of ${count}.` : alt}
            className="relative w-full overflow-hidden rounded-lg ring-1 ring-foreground/10 dark:ring-white/10"
            style={{ aspectRatio: `${width} / ${height}` }}
          >
            <div aria-hidden className="bg-foreground absolute inset-0" style={mask} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${base}/page-${n}-colour.webp`} alt="" loading="lazy" width={width} height={height} className="absolute inset-0 size-full dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${base}/page-${n}-colour-dark.webp`} alt="" loading="lazy" width={width} height={height} className="absolute inset-0 hidden size-full dark:block" />
          </div>
        );
      })}
      {note.pdf ? (
        <figcaption className="text-muted-foreground text-sm">
          <a href={`${base}/${slug}.pdf`} download className="text-primary underline underline-offset-4">
            Download the note as PDF
          </a>
        </figcaption>
      ) : null}
    </figure>
  );
}
