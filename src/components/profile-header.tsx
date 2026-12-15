"use client";

import Image from "next/image";
import Link from "next/link";
import { identity } from "@/data/profile";
import DualPatchPanel from "./cover/dual-patch-panel";
import FlipSentences from "./flip-sentences";
import { VerifiedIcon } from "./icons";
import { useClickSound } from "@/hooks/use-click-sound";

export default function ProfileHeader() {
  const [playClick] = useClickSound();
  const flipSentences: React.ReactNode[] = identity.flipSentences;

  return (
    <div className="relative screen-line-bottom after:z-30 border-x border-line">
      {/* Static patch-panel cover */}
      <aside aria-label="Decorative cover" className="contents">
        <figure className="relative block w-full px-0 py-2 sm:py-2.5">
          <DualPatchPanel viewBox="0 77 1300 306" sound />
        </figure>
      </aside>

      {/* Profile row: Square-framed avatar on left, Name & Flip sentences on right */}
      <div className="grid grid-cols-[auto_1fr] items-end">
        {/* Avatar square cell */}
        <div className="relative z-20 -mt-10 sm:-mt-12 lg:-mt-14 shrink-0 border-t border-r border-line bg-background p-1 sm:p-1.5">
          <div className="relative size-24 sm:size-28 lg:size-32 rounded-full ring-1 ring-border ring-offset-2 ring-offset-background overflow-hidden">
            <Image
              src="/img/portrait.jpg"
              alt="Rajkumar Neupane"
              width={160}
              height={160}
              sizes="160px"
              className="block size-full rounded-full object-cover select-none cursor-pointer transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]"
              loading="eager"
              fetchPriority="high"
              onClick={playClick}
            />
          </div>
        </div>

        {/* Name and flip sentences anchored to bottom with hairline dividers */}
        <div className="flex min-w-0 flex-col justify-end">
          <div className="flex items-center gap-2 border-t border-line py-2 sm:py-2.5 pl-3 sm:pl-4 pr-3">
            <h1 className="-translate-y-px text-[1.25rem]/tight min-[390px]:text-[1.35rem]/tight font-medium tracking-tight sm:text-2xl md:text-[1.85rem]/none lg:text-[2rem]/none truncate sm:overflow-visible">
              {identity.name}
            </h1>
            <VerifiedIcon
              className="size-4.5 select-none text-led-green/90 shrink-0"
              aria-hidden
            />
            {/* The one action a first-time visitor needs; phones get it from the bottom bar. */}
            <Link
              href="/resume"
              className="ml-auto hidden shrink-0 items-center rounded-lg border border-line bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted sm:inline-flex"
            >
              Resume
            </Link>
          </div>

          <div className="border-t border-line py-1.5 sm:py-2 pl-3 sm:pl-4 pr-3">
            <FlipSentences
              sentences={flipSentences}
              className="flex items-center"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
