import { permanentRedirect } from 'next/navigation';

// The docs hub (a map of Labs, Projects and CCNA Labs) is retired: the site's top bar links to
// each section directly. `/docs` stays as an address, for old links and bookmarks, and lands on
// the labs. Section pages live under `(fuma-docs)/docs/[...slug]`.
export default function DocsIndex() {
  permanentRedirect('/docs/labs');
}
