import { certInterfaces, experience, identity, labLog, links, projects, story } from '@/data/profile';
import { blog, postDate } from '@/lib/blog';
import { getPosts } from '@/lib/blog-posts';
import { author, siteDescription, siteUrl } from '@/lib/shared';

const abs = (path: string) => (path.startsWith('http') ? path : new URL(path, siteUrl).toString());

/**
 * Plain Markdown equivalents for the 7 React-designed overview pages (`AGENTS.md`
 * keeps overview `.mdx` bodies to a single React tag for visual layout, so
 * AI agents and `/llms-full.txt` read these structured summaries instead of raw JSX tags).
 */
export function getOverviewMarkdown(url: string): string | undefined {
  switch (url) {
    case '/docs/projects':
      return [
        '## Open-source projects',
        '',
        `- **[Marrow](${abs('/docs/projects/marrow')})** (TypeScript, ELK, Vite): Declarative network topology compiler. Turns YAML network descriptions into interactive, self-contained offline HTML diagrams and standalone SVGs. Live studio: https://marrowdiagram.vercel.app/ · Source: https://github.com/raiz-toff/Marrow`,
        `- **[MileWage](${abs('/docs/projects/milewage')})** (Kotlin, Jetpack Compose, Fastify, SQLite, Docker, Tailscale): Self-hosted mileage and earnings tracker for delivery and ride-hail drivers. An Android app records shifts offline with GPS; a home server you own stores the data over Tailscale. Source: https://github.com/raiz-toff/Milewage`,
        `- **[tunit](${abs('/docs/projects/tunit')})** (Go, single binary): Hardware quality-control, CPU thermal stress, network diagnostic, and HTTP load testing tool for Windows, Linux, and macOS repair benches and CI. Source: https://github.com/raiz-toff/tunit`,
        `- **[GiveItAccess](${abs('/blog/giveitaccess')})** (Python, Linux, Windows): Capability-based secret broker that moves SSH keys and API tokens to a separate OS account so AI coding agents can run read checks while writes wait for human approval.`,
        `- **[Comma](${abs('/docs/projects/comma')})** (Retired · MIT): Local-first PWA and React Native earnings tracker for gig workers, succeeded by MileWage. Source: https://github.com/raiz-toff/Comma`,
      ].join('\n');

    case '/docs/projects/milewage':
      return [
        '## What MileWage does',
        '',
        '- **Records the shift:** Native Android app (Kotlin, Jetpack Compose, Android 8.0+) tracks GPS with the screen off, works offline for weeks, and needs no Google Play Services.',
        '- **Counts the miles:** Derives shifts, trips, stops, active miles, and deadhead miles from the GPS track.',
        '- **Keeps the money:** Tracks earnings, expenses with receipt photos, vehicles, odometer readings, parking, and tolls.',
        '- **Prepares tax records:** Supports mileage deduction rules for Canada, the United States, and Great Britain (or custom rates) with PDF reports and CSV exports.',
        '- **Backs up the data:** Nightly encrypted backups with an owner-held recovery key.',
        '',
        '## Stack & architecture',
        '',
        '- **Licence:** AGPL-3.0',
        '- **Server:** Fastify and SQLite in Docker behind Caddy (single-driver self-hosted server)',
        '- **Web app:** React with Material Design 3',
        '- **Phone app:** Kotlin and Jetpack Compose',
        '- **Network:** Private Tailscale tailnet, home LAN HTTP, or standalone demo mode',
        `- **Predecessor:** [Comma](${abs('/docs/projects/comma')}) (retired)`,
        '- **Source & releases:** https://github.com/raiz-toff/Milewage · https://github.com/raiz-toff/Milewage/releases/latest',
      ].join('\n');

    case '/docs/projects/comma':
      return [
        '> **Status:** Comma was archived on 2026-11-11 and replaced by [MileWage](' + abs('/docs/projects/milewage') + ').',
        '',
        '## Summary',
        '',
        'Built for drivers on DoorDash, Uber Eats, SkipTheDishes, Instacart, and Amazon Flex. Recorded shifts with GPS, split active and deadhead distance, logged deductible expenses, and estimated tax set-asides for Canada, the US, the UK, and Nepal with optional AES-256-GCM Google Drive sync.',
        '',
        '## Architecture & retrospectives',
        '',
        `- [Architecture](${abs('/docs/projects/comma/architecture')}): Two apps (Expo React Native + Vanilla JS PWA), shared data model, and country/platform registries.`,
        `- [GPS tracking](${abs('/docs/projects/comma/gps-tracking')}): Browser vs native Android foreground GPS tracking and distance filtering.`,
        `- [Sync engine](${abs('/docs/projects/comma/sync-engine')}): Serverless Google Drive appDataFolder sync, interoperability defects found in July 2026, and the simplification audit.`,
        `- [Retirement decision record](${abs('/docs/projects/comma/decisions/retire-comma')}): ADR explaining why Comma ended and MileWage moved to a self-hosted server.`,
      ].join('\n');

    case '/docs/labs':
      return [
        '## Networking & switching labs',
        '',
        `- [CDP & LLDP on multi-vendor switches](${abs('/docs/labs/multi-vendor')}): Run CDP and LLDP side by side in Cisco CML and isolate Cisco discovery from third-party links.`,
        `- [Router-on-a-Stick office network](${abs('/docs/labs/office-setup')}): Three department VLANs, 802.1Q subinterfaces on Cisco IOSv, port security, and central Dnsmasq DHCP/DNS.`,
        `- [VLAN & trunking lab series](${abs('/docs/labs/vlan-labs')}): [Access ports](${abs('/docs/labs/vlan-labs/access-vlan')}), [802.1Q VLAN trunking](${abs('/docs/labs/vlan-labs/vlan-trunk')}), and [Inter-VLAN routing & VTP](${abs('/docs/labs/vlan-labs/intervlan-routing')}).`,
        '',
        '## Homelab & virtualization guides',
        '',
        `- [Proxmox, MikroTik and Catalyst homelab](${abs('/docs/labs/my-homelab')}): MikroTik hAP ax2 gateway, Cisco Catalyst 3560-CX Layer 3 core switch, and Proxmox VE 9.1 host running 11 VMs and containers.`,
        `- [Homelab & VM setup series](${abs('/docs/labs/homelab-setup')}): [Proxmox Wi-Fi NAT](${abs('/docs/labs/homelab-setup/proxmox-problems-and-solutions')}), [EVE-NG in Proxmox](${abs('/docs/labs/homelab-setup/eve-ng-setup-in-proxmox')}), [Linux QEMU image in EVE-NG](${abs('/docs/labs/homelab-setup/how-to-setup-linux-image')}), [Fix Cisco IOL nodes in EVE-NG](${abs('/docs/labs/homelab-setup/node-not-starting-in-eve-ng')}), [Cisco CML in Proxmox](${abs('/docs/labs/homelab-setup/setup-cml-in-proxmox-server')}), [Local GitLab on Proxmox](${abs('/docs/labs/homelab-setup/setting-up-gitlab')}), and [Fedora Server kiosk mode](${abs('/docs/labs/homelab-setup/kiosk-mode-in-fedora-server')}).`,
        '',
        '## Windows Server & PowerShell labs',
        '',
        `- [Windows Server & PowerShell overview](${abs('/docs/labs/windows-powershell')}): [Active Directory DS](${abs('/docs/labs/windows-powershell/active-directory')}), [DHCP Server](${abs('/docs/labs/windows-powershell/dhcp-server')}), [Group Policy (GPO)](${abs('/docs/labs/windows-powershell/group-policy')}), [Remote software deployment](${abs('/docs/labs/windows-powershell/centralized-deployment')}), [PowerShell GUI dashboard](${abs('/docs/labs/windows-powershell/powershell-gui')}), [Basic AD script](${abs('/docs/labs/windows-powershell/powershell-basic')}), [Advanced AD script](${abs('/docs/labs/windows-powershell/powershell-advanced')}), and [IPv4 validator](${abs('/docs/labs/windows-powershell/ip-checking')}).`,
      ].join('\n');

    case '/docs/labs/vlan-labs':
      return [
        '## VLAN & Trunking Lab Series',
        '',
        `1. **[Cisco 2960 access port VLANs](${abs('/docs/labs/vlan-labs/access-vlan')})**: Split one Catalyst 2960 switch into SALES (VLAN 10) and ENGINEERING (VLAN 20) and verify Layer 2 isolation.`,
        `2. **[Cisco 2960 802.1Q VLAN trunking](${abs('/docs/labs/vlan-labs/vlan-trunk')})**: Carry VLAN 10 and VLAN 20 across two switches over one Gigabit trunk with native VLAN 199.`,
        `3. **[Cisco inter-VLAN routing and ROAS](${abs('/docs/labs/vlan-labs/intervlan-routing')})**: Propagate VLANs across VTP Server/Transparent/Client switches and route between VLANs using dedicated interfaces and 802.1Q Router-on-a-Stick subinterfaces.`,
      ].join('\n');

    case '/docs/labs/windows-powershell':
      return [
        '## Windows Server & PowerShell Lab Series',
        '',
        `- [Active Directory Services & User Creation](${abs('/docs/labs/windows-powershell/active-directory')})`,
        `- [DHCP Server Installation & Configuration](${abs('/docs/labs/windows-powershell/dhcp-server')})`,
        `- [Group Policy Management & GPO Creation](${abs('/docs/labs/windows-powershell/group-policy')})`,
        `- [Remote Software Deployment with PowerShell](${abs('/docs/labs/windows-powershell/centralized-deployment')})`,
        `- [PowerShell IT Management Dashboard (WinForms GUI)](${abs('/docs/labs/windows-powershell/powershell-gui')})`,
        `- [Basic PowerShell Administration Script](${abs('/docs/labs/windows-powershell/powershell-basic')})`,
        `- [Active Directory Management Script (Advanced)](${abs('/docs/labs/windows-powershell/powershell-advanced')})`,
        `- [PowerShell IPv4 Address Validator](${abs('/docs/labs/windows-powershell/ip-checking')})`,
        '- Companion repository: https://github.com/raiz-toff/POWERSHELL_SCRIPTING',
      ].join('\n');

    case '/docs/labs/homelab-setup':
      return [
        '## Homelab & VM Setup Guides',
        '',
        `- [Proxmox Wi-Fi Sharing via Linux NAT](${abs('/docs/labs/homelab-setup/proxmox-problems-and-solutions')})`,
        `- [EVE-NG Community Edition in Proxmox](${abs('/docs/labs/homelab-setup/eve-ng-setup-in-proxmox')})`,
        `- [Add a Linux QEMU Image in EVE-NG](${abs('/docs/labs/homelab-setup/how-to-setup-linux-image')})`,
        `- [Fix Cisco IOL Nodes in EVE-NG](${abs('/docs/labs/homelab-setup/node-not-starting-in-eve-ng')})`,
        `- [Cisco CML in Proxmox](${abs('/docs/labs/homelab-setup/setup-cml-in-proxmox-server')})`,
        `- [Local GitLab Server on Proxmox](${abs('/docs/labs/homelab-setup/setting-up-gitlab')})`,
        `- [Fedora Server Kiosk Mode](${abs('/docs/labs/homelab-setup/kiosk-mode-in-fedora-server')})`,
        `- Full architecture: [Proxmox, MikroTik and Catalyst homelab](${abs('/docs/labs/my-homelab')})`,
      ].join('\n');

    default:
      return undefined;
  }
}

export function buildProfileMarkdown(): string {
  const certs = certInterfaces
    .map((c) => `- **${c.desc}**${c.date ? ` (${c.date})` : ''}${c.href ? ` · [Verify](${c.href})` : ''}`)
    .join('\n');

  const exp = experience
    .map((company) => {
      const roles = company.positions
        .map((pos) => {
          const bullets = pos.notes.map((n) => `  - ${n}`).join('\n');
          return `- **${pos.title}** at **${company.org}** (${company.where} · ${pos.period})\n${bullets}`;
        })
        .join('\n');
      return roles;
    })
    .join('\n');

  const proj = projects
    .map(
      (p) =>
        `- **[${p.name}](${abs(p.page ?? p.docs ?? p.source ?? '/docs/projects')})** (${p.stack}): ${p.description}${
          p.source ? ` · Source: ${p.source}` : ''
        }`,
    )
    .join('\n');

  const featuredLabs = labLog
    .map((l) => `- [${l.title}](${abs(l.href)}) (${l.date}): ${l.blurb}`)
    .join('\n');

  const recentPosts = getPosts()
    .map((p) => `- [${p.title}](${abs(p.url)})${p.description ? `: ${p.description}` : ''}`)
    .join('\n');

  return [
    `# ${identity.name} (${abs('/')})`,
    '',
    `> ${siteDescription}`,
    '',
    `- **Location:** ${identity.location} (open to Junior Network Engineer, NOC Technician, Network Support, and Systems/Infrastructure roles across Toronto & the GTA, Ontario)`,
    `- **Education:** Computer Systems Technician - Networking Diploma, Canadore College (Sep 2023 - Apr 2025)`,
    `- **GitHub:** ${links.github}`,
    `- **LinkedIn:** ${author.linkedin}`,
    `- **Credly:** ${links.credly}`,
    `- **X (Twitter):** ${links.x}`,
    `- **Contact:** ${abs('/contact')}`,
    `- **Learning Roadmap:** ${abs('/roadmap')}`,
    '',
    '## Certifications',
    '',
    certs,
    '',
    '## Open-Source Projects',
    '',
    proj,
    `- **[GiveItAccess](${abs('/blog/giveitaccess')})** (python · linux · windows): Capability secret broker keeping SSH keys and API tokens isolated from AI coding agents.`,
    '',
    '## Experience & Education',
    '',
    exp,
    '',
    '## Featured Lab Guides',
    '',
    featuredLabs,
    `- [Browse all network, Proxmox, and Windows Server labs](${abs('/docs/labs')})`,
    '',
    '## Blog Posts',
    '',
    recentPosts,
    '',
  ].join('\n');
}

export function buildAboutMarkdown(): string {
  const chapters = story
    .map((ch) => [`## ${ch.title}`, '', ...ch.paragraphs, ''].join('\n'))
    .join('\n');

  return [
    `# About ${identity.name} (${abs('/about')})`,
    '',
    '> From chip-level motherboard repair in Kathmandu to passing the Cisco CCNA 200-301 and running a Proxmox and MikroTik home lab in Toronto.',
    '',
    chapters.trim(),
    '',
    '## Related links',
    '',
    `- [Fixing dead motherboards in Kathmandu](${abs('/blog/computer-repairing-in-nepal')})`,
    `- [Passing the CCNA (19 days, 300+ topologies)](${abs('/blog/ccna-journey')})`,
    `- [Proxmox, MikroTik and Catalyst homelab](${abs('/docs/labs/my-homelab')})`,
    `- [tunit hardware QC and stress tool](${abs('/docs/projects/tunit')})`,
    `- [Photography gallery](${abs('/gallery')})`,
    '',
  ].join('\n');
}

export function buildBlogIndexMarkdown(): string {
  const items = getPosts()
    .map((p) => {
      const d = p.date ? p.date.toISOString().slice(0, 10) : '';
      const tags = p.tags.length ? ` [${p.tags.map((t) => t.name).join(', ')}]` : '';
      return `- **[${p.title}](${abs(p.url)})**${d ? ` (${d})` : ''}${tags}${p.description ? `: ${p.description}` : ''}`;
    })
    .join('\n');

  return [
    `# Blog · ${identity.name} (${abs('/blog')})`,
    '',
    '> Networking, homelab, and hardware field notes: Cisco CCNA, Proxmox, Linux security, and open-source tools.',
    '',
    items,
    '',
  ].join('\n');
}

export async function getBlogPostMarkdown(slug: string): Promise<string | null> {
  const page = blog.getPage([slug]);
  if (!page) return null;
  const date = postDate(page.data.date);
  const tags = page.data.tags ?? [];
  const processed = await page.data.getText('processed');
  const lines = [
    `# ${page.data.title} (${abs(page.url)})`,
    '',
    ...(page.data.description ? [`> ${page.data.description}`, ''] : []),
    ...(date ? [`- **Published:** ${date.toISOString().slice(0, 10)}`] : []),
    ...(tags.length ? [`- **Tags:** ${tags.join(', ')}`] : []),
    ...(date || tags.length ? [''] : []),
    processed.trim(),
    '',
  ];
  return lines.join('\n');
}
