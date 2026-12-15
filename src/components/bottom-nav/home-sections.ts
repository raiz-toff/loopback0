import type { BottomNavLink } from "./context";

/** Homepage anchors, in page order. Ids match the <Panel id> values on the front page. */
export const HOME_SECTIONS: BottomNavLink[] = [
  { label: "About", href: "/#about" },
  { label: "Tech Stack", href: "/#stack" },
  { label: "Experience", href: "/#experience" },
  { label: "Certifications", href: "/#certs" },
  { label: "Blog", href: "/#blog" },
  { label: "Labs", href: "/#lab-log" },
  { label: "Projects", href: "/#projects" },
  { label: "Roadmap", href: "/#roadmap" },
];

/** Zen home view anchors, in page order. Same ids as above where the section exists in both views. */
export const ZEN_SECTIONS: BottomNavLink[] = [
  { label: "About", href: "/#about" },
  { label: "Home lab", href: "/#stack" },
  { label: "Labs", href: "/#lab-log" },
  { label: "Projects", href: "/#projects" },
  { label: "Certifications", href: "/#certs" },
  { label: "Experience", href: "/#experience" },
  { label: "Writing", href: "/#blog" },
];
