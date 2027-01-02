import type { TOCItemType } from 'fumadocs-core/toc';
import { OverviewGrid, OverviewHeading, OverviewPicture, type OverviewItem } from './overview-parts';

export const LABS_OVERVIEW_TOC: TOCItemType[] = [
  { title: 'Networking & Switching', url: '#networking-switching', depth: 2 },
  { title: 'Windows Server & PowerShell', url: '#windows-server-powershell', depth: 2 },
  { title: 'Homelab & Virtualization', url: '#homelab-virtualization', depth: 2 },
];

// Overview of /docs/labs: every lab or lab group as a picture card, in the two
// groups the section is organised by.

const NETWORKING: OverviewItem[] = [
  {
    label: 'Multi-Vendor',
    href: '/docs/labs/multi-vendor',
    headline: 'CDP & LLDP Across Vendors',
    detail: 'Run CDP and LLDP side by side across Cisco and third-party zones, including one-way boundary links.',
    visual: <OverviewPicture src="/img/lab-log/multi-vendor.jpg" alt="Multi-vendor CDP and LLDP topology" lead />,
  },
  {
    label: 'SOHO Setup',
    href: '/docs/labs/office-setup',
    headline: 'Office Network Setup',
    detail: 'A small office build with VLAN segmentation, Router-on-a-Stick, and a central Dnsmasq server.',
    visual: <OverviewPicture src="/img/lab-log/office-setup-topology.webp" alt="Office network topology" />,
  },
  {
    label: 'L2 Switching',
    headline: 'VLAN & Trunking',
    detail: 'Layer 2 segmentation on Cisco Catalyst 2960 switches: access ports, 802.1Q trunks, and VTP.',
    visual: <OverviewPicture src="/img/lab-log/access-vlan.png" alt="Access port VLAN lab" />,
    links: [
      { label: 'Overview', href: '/docs/labs/vlan-labs' },
      { label: 'Access Port', href: '/docs/labs/vlan-labs/access-vlan' },
      { label: 'Trunk Port', href: '/docs/labs/vlan-labs/vlan-trunk' },
    ],
  },
  {
    label: 'Routing',
    href: '/docs/labs/vlan-labs/intervlan-routing',
    headline: 'Inter-VLAN Routing',
    detail: 'Router-on-a-Stick (ROAS) and Layer 3 switching to route between VLANs.',
    visual: <OverviewPicture src="/img/lab-log/intervlan-routing.webp" alt="Inter-VLAN routing topology" />,
  },
];

const WINDOWS: OverviewItem[] = [
  {
    label: 'Windows Server',
    headline: 'Active Directory & Services',
    detail: 'Deploy AD DS, configure central DHCP servers, and implement Group Policy Objects (GPOs).',
    visual: (
      <OverviewPicture
        src="/img/lab-log/labs-active-directory-light.png"
        srcDark="/img/lab-log/labs-active-directory-dark.png"
        alt="Active Directory Users and Computers highlighting CST170 OU"
      />
    ),
    links: [
      { label: 'AD Setup', href: '/docs/labs/windows-powershell/active-directory' },
      { label: 'DHCP Server', href: '/docs/labs/windows-powershell/dhcp-server' },
      { label: 'Group Policy', href: '/docs/labs/windows-powershell/group-policy' },
    ],
  },
  {
    label: 'Automation',
    headline: 'PowerShell Administration',
    detail: 'Automate AD account management, remote software installs, and build full Windows Forms admin GUIs.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/labs-powershell-admin-light.png"
        srcDark="/img/lab-log/labs-powershell-admin-dark.png"
        alt="PowerShell System Health Checks GUI and WinRM fan-out"
      />
    ),
    links: [
      { label: 'Deployment', href: '/docs/labs/windows-powershell/centralized-deployment' },
      { label: 'GUI Dashboard', href: '/docs/labs/windows-powershell/powershell-gui' },
      { label: 'AD Scripts', href: '/docs/labs/windows-powershell/powershell-advanced' },
    ],
  },
  {
    label: 'Scripting Utilities',
    headline: 'Administrative Tools',
    detail: 'Targeted utility scripts for directory administration and automated input validation.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/labs-powershell-scripts-light.png"
        srcDark="/img/lab-log/labs-powershell-scripts-dark.png"
        alt="PowerShell switch-case rotary function selector"
      />
    ),
    links: [
      { label: 'Basic AD Script', href: '/docs/labs/windows-powershell/powershell-basic' },
      { label: 'IP Validator', href: '/docs/labs/windows-powershell/ip-checking' },
    ],
  },
];

const HOMELAB: OverviewItem[] = [
  {
    label: 'Architecture',
    href: '/docs/labs/my-homelab',
    headline: 'My Homelab',
    detail: 'MikroTik hAP ax2 gateway, Catalyst 3560-CX Layer 3 core, and one Proxmox host running eleven guests.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/labs-my-homelab-light.png"
        srcDark="/img/lab-log/labs-my-homelab-dark.png"
        alt="2:1 axonometric MikroTik, Catalyst 3560-CX, and Proxmox homelab stack"
      />
    ),
  },
  {
    label: 'Proxmox & Emulators',
    headline: 'EVE-NG & Cisco CML Setup',
    detail: 'Host Wi-Fi NAT routing, nested virtualization, VM deployment, QEMU Linux nodes, and Cisco IOL fixes.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-eveng-proxmox-light.png"
        srcDark="/img/lab-log/homelab-eveng-proxmox-dark.png"
        alt="Nested EVE-NG execution rings inside Proxmox VE"
      />
    ),
    links: [
      { label: 'Overview', href: '/docs/labs/homelab-setup' },
      { label: 'Proxmox NAT', href: '/docs/labs/homelab-setup/proxmox-problems-and-solutions' },
      { label: 'EVE-NG', href: '/docs/labs/homelab-setup/eve-ng-setup-in-proxmox' },
      { label: 'Linux Image', href: '/docs/labs/homelab-setup/how-to-setup-linux-image' },
      { label: 'Fix Cisco IOL', href: '/docs/labs/homelab-setup/node-not-starting-in-eve-ng' },
      { label: 'Cisco CML', href: '/docs/labs/homelab-setup/setup-cml-in-proxmox-server' },
    ],
  },
  {
    label: 'Self-Hosted Linux',
    headline: 'GitLab & Fedora Kiosk',
    detail: 'Local GitLab Omnibus VM for dual-remote CI/CD and a locked-down Fedora Server display kiosk.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-gitlab-proxmox-light.png"
        srcDark="/img/lab-log/homelab-gitlab-proxmox-dark.png"
        alt="Proxmox Lenovo Legion server paired with dual Git remotes"
      />
    ),
    links: [
      { label: 'Local GitLab', href: '/docs/labs/homelab-setup/setting-up-gitlab' },
      { label: 'Fedora Kiosk', href: '/docs/labs/homelab-setup/kiosk-mode-in-fedora-server' },
    ],
  },
];

/** Overview page body for the Labs section. Registered as an MDX component. */
export function LabsOverview() {
  return (
    <div className="not-prose">
      <OverviewHeading id="networking-switching">Networking & Switching</OverviewHeading>
      <OverviewGrid items={NETWORKING} />
      <OverviewHeading id="windows-server-powershell">Windows Server & PowerShell</OverviewHeading>
      <OverviewGrid items={WINDOWS} />
      <OverviewHeading id="homelab-virtualization">Homelab & Virtualization</OverviewHeading>
      <OverviewGrid items={HOMELAB} />
    </div>
  );
}
