import { techStack } from "@/data/profile";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "./panel";

const GROUPS: { label: string; index: string; names: string[] }[] = [
  {
    index: "01",
    label: "Network & Systems",
    names: [
      "Cisco IOS",
      "EVE-NG",
      "Cisco CML",
      "Packet Tracer",
      "Proxmox VE",
      "Wireshark",
      "MikroTik RouterOS",
      "Linux",
      "Windows Server",
    ],
  },
  {
    index: "02",
    label: "Automation & Tooling",
    names: [
      "Python",
      "PowerShell",
      "Prometheus",
      "Grafana",
      "Docker",
      "Git / GitLab",
    ],
  },
  {
    index: "03",
    label: "Web & Design",
    names: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Fumadocs",
      "Astro",
      "Hugo",
      "Illustrator",
      "Photoshop",
      "SVG",
    ],
  },
];

export default function TechStack() {
  return (
    <Panel id="stack">
      <PanelHeader>
        <PanelTitle>
          Stack
        </PanelTitle>
      </PanelHeader>
      <PanelContent className="p-0">
        {GROUPS.map((group, gi) => (
          <div
            key={group.label}
            className={`grid gap-y-3 p-4 sm:grid-cols-[12rem_1fr] ${
              gi < GROUPS.length - 1 ? "border-b border-line" : ""
            }`}
          >
            <p className="font-mono text-sm text-muted-foreground">
              <span className="mr-2 text-foreground/40">{group.index}</span>
              {group.label}
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {group.names.map((name) => {
                const item = techStack.find((t) => t.name === name);
                return (
                  <li key={name}>
                    <a
                      href={item?.href}
                      title={item?.role}
                      aria-label={item?.role ? `${name} — ${item.role}` : name}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative flex h-6 items-center gap-1.5 rounded-full bg-zinc-50/80 px-2.5 font-mono text-xs inset-ring-1 inset-ring-border transition-colors after:absolute after:-inset-1.5 after:content-[''] hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-foreground dark:bg-zinc-900/80 dark:hover:bg-zinc-800"
                    >
                      {name}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </PanelContent>
    </Panel>
  );
}
