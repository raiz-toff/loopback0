/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { OverviewFacts, OverviewHeading, OverviewHero, OverviewPages, OverviewPicture, OverviewPoints } from './overview-parts';
import { StarlightLinkButton as LinkButton } from './starlight-compat';

// Single evergreen overview page for /docs/projects/milewage.
// Detailed docs, releases, and ADRs live directly in github.com/raiz-toff/Milewage
// so nothing gets duplicated or goes stale across two repos.

const FEATURES = [
  { title: 'Records the shift', text: 'The Android app tracks GPS with the screen off and works offline for weeks. It needs nothing from Google.' },
  { title: 'Counts the miles', text: 'Shifts, trips and stops are derived from the GPS track, with active and deadhead miles as an estimate.' },
  { title: 'Keeps the money', text: 'Earnings, expenses with receipt photos, vehicles, odometer readings, parking and tolls.' },
  { title: 'Prepares tax records', text: 'Mileage deductions for Canada, the United States and Great Britain, or a rate you set, with a PDF report and CSV files.' },
  { title: 'Backs up the data', text: 'Nightly encrypted backups, with a recovery key that only the owner holds.' },
];

const FACTS = [
  { label: 'Licence', value: 'AGPL-3.0' },
  { label: 'Server', value: 'Fastify and SQLite in Docker, behind Caddy' },
  { label: 'Web app', value: 'React, Material Design 3' },
  { label: 'Phone app', value: 'Kotlin, Jetpack Compose, Android 8.0 or later' },
  { label: 'Network', value: 'Tailscale, plain HTTP on the home LAN, or standalone demo mode' },
  { label: 'Tenancy', value: 'One driver per server' },
  {
    label: 'Predecessor',
    value: (
      <>
        <Link href="/docs/projects/comma">Comma</Link>, retired
      </>
    ),
  },
];

const DOC_LINKS = [
  { title: 'Latest release & changelog', description: 'Current version, release notes, APK downloads, and open items.', href: 'https://github.com/raiz-toff/Milewage/releases/latest' },
  { title: 'Documentation & setup', description: 'README, install steps, and development notes in the MileWage repo.', href: 'https://github.com/raiz-toff/Milewage/tree/main/docs' },
  { title: 'Architecture decisions', description: 'ADRs covering the native Android app, tracking, and distance gating.', href: 'https://github.com/raiz-toff/Milewage/tree/main/docs/adr' },
  { title: 'The story behind MileWage', description: 'From a spreadsheet, to Macadam, to Comma, to a home server.', href: 'https://github.com/raiz-toff/Milewage/blob/main/docs/story.md' },
];

/** Overview page body for the MileWage project. Registered as an MDX component. */
export function MileWageOverview() {
  return (
    <>
      <OverviewHero
        identity={
          <>
            <img className="h-16 w-auto dark:hidden" src="/img/milewage/lockup.svg" alt="MileWage" />
            <img className="hidden h-16 w-auto dark:block" src="/img/milewage/lockup-reverse.svg" alt="MileWage" />
          </>
        }
        visual={<OverviewPicture src="/blog/covers/milewage.png" alt="A phone sends shift data over a private Tailscale link to a server at home" />}
        actions={
          <>
            <LinkButton href="https://github.com/raiz-toff/Milewage" icon="github">Source Repository</LinkButton>
            <LinkButton href="https://github.com/raiz-toff/Milewage/releases/latest" variant="secondary" icon="external">Latest Release</LinkButton>
          </>
        }
      />
      <div className="not-prose">
        <OverviewHeading>What it does</OverviewHeading>
        <OverviewPoints items={FEATURES} />
        <OverviewHeading>Stack</OverviewHeading>
        <OverviewFacts items={FACTS} />
        <OverviewHeading>Docs (in the repo)</OverviewHeading>
        <OverviewPages items={DOC_LINKS} />
      </div>
    </>
  );
}
