import {
  OverviewGrid,
  OverviewHeading,
  OverviewHero,
  OverviewPicture,
  OverviewStory,
  type OverviewItem,
} from './overview-parts';
import { StarlightLinkButton as LinkButton } from './starlight-compat';
import { Topology } from './topology';

// Overview of /docs/labs/homelab-setup.

const BASE = '/docs/labs/homelab-setup';

const STORY = [
  {
    text: 'A headless Proxmox VE server gets internet access through a Linux laptop over one Ethernet cable with IP forwarding and iptables NAT.',
    href: `${BASE}/proxmox-problems-and-solutions`,
    page: 'Proxmox Wi-Fi NAT',
  },
  {
    text: 'Nested virtualization turns on at the host kernel so EVE-NG Community Edition and Cisco CML can boot inside Proxmox virtual machines.',
    href: `${BASE}/eve-ng-setup-in-proxmox`,
    page: 'EVE-NG in Proxmox',
  },
  {
    text: 'Custom Linux QEMU ISOs go onto the EVE-NG server over SFTP, and an iourc key fixes Cisco IOL nodes that refuse to open a console.',
    href: `${BASE}/node-not-starting-in-eve-ng`,
    page: 'EVE-NG nodes & IOL',
  },
  {
    text: 'Self-hosted services join the lab: a static-IP GitLab VM for CI/CD practice and a locked-down Fedora Server display kiosk.',
    href: `${BASE}/setting-up-gitlab`,
    page: 'GitLab & Fedora kiosk',
  },
];

const HYPERVISOR_AND_EMULATORS: OverviewItem[] = [
  {
    label: 'Proxmox VE',
    href: `${BASE}/proxmox-problems-and-solutions`,
    headline: 'Proxmox Wi-Fi Sharing via Linux NAT',
    detail: 'Route a headless Proxmox host through a laptop Wi-Fi connection when no switch port is free.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-proxmox-nat-light.png"
        srcDark="/img/lab-log/homelab-proxmox-nat-dark.png"
        alt="Proxmox Wi-Fi NAT routing schematic"
        lead
      />
    ),
  },
  {
    label: 'EVE-NG',
    href: `${BASE}/eve-ng-setup-in-proxmox`,
    headline: 'EVE-NG Community Edition in Proxmox',
    detail: 'Enable nested virtualization, build the VM with host CPU passthrough, and run the EVE-NG setup wizard.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-eveng-proxmox-light.png"
        srcDark="/img/lab-log/homelab-eveng-proxmox-dark.png"
        alt="Nested EVE-NG execution rings inside Proxmox VE"
      />
    ),
  },
  {
    label: 'EVE-NG',
    href: `${BASE}/how-to-setup-linux-image`,
    headline: 'Linux Image in EVE-NG',
    detail: 'Upload a Linux ISO over SFTP into the QEMU addons folder and install it from the VNC console.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-eveng-linux-light.png"
        srcDark="/img/lab-log/homelab-eveng-linux-dark.png"
        alt="Linux ISO platter seating into EVE-NG QEMU tray"
      />
    ),
  },
  {
    label: 'Troubleshooting',
    href: `${BASE}/node-not-starting-in-eve-ng`,
    headline: 'Fix Cisco IOL Nodes in EVE-NG',
    detail: 'Generate the hostname-bound iourc key and reset wrapper permissions when IOL nodes stay inactive.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-eveng-iol-light.png"
        srcDark="/img/lab-log/homelab-eveng-iol-dark.png"
        alt="Cisco IOL router node activated by iourc semicolon key"
      />
    ),
  },
  {
    label: 'Cisco CML',
    href: `${BASE}/setup-cml-in-proxmox-server`,
    headline: 'Cisco CML in Proxmox',
    detail: 'Attach the installer and Reference Platform ISOs, copy node images to disk, and register CML Personal.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-cml-proxmox-light.png"
        srcDark="/img/lab-log/homelab-cml-proxmox-dark.png"
        alt="Dual CML installer and refplat ISOs merging into Proxmox VirtIO disk"
      />
    ),
  },
];

const SERVICES_AND_LINUX: OverviewItem[] = [
  {
    label: 'GitOps & CI/CD',
    href: `${BASE}/setting-up-gitlab`,
    headline: 'Local GitLab Server on Proxmox',
    detail: 'Run GitLab Omnibus in a full VM instead of LXC, assign a static IP, and push to dual GitLab/GitHub remotes.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-gitlab-proxmox-light.png"
        srcDark="/img/lab-log/homelab-gitlab-proxmox-dark.png"
        alt="Proxmox Lenovo Legion server paired with dual origin and prod Git remotes"
      />
    ),
  },
  {
    label: 'Fedora Server',
    href: `${BASE}/kiosk-mode-in-fedora-server`,
    headline: 'Fedora Server Kiosk Mode',
    detail: 'One root bash script that configures Openbox, Chromium kiosk flags, Xorg pointer lock, and a systemd unit.',
    visual: (
      <OverviewPicture
        src="/img/lab-log/homelab-fedora-kiosk-light.png"
        srcDark="/img/lab-log/homelab-fedora-kiosk-dark.png"
        alt="Locked Fedora Server kiosk viewport with severed Xorg pointer input"
      />
    ),
  },
];

/** Overview page body for the Homelab & VM Setup guide series. Registered as an MDX component. */
export function HomelabSetupOverview() {
  return (
    <>
      <Topology
        src="/projects/network-map/my-homelab.html"
        title="Home lab topology where Proxmox, EVE-NG, Cisco CML, and GitLab run"
        height={420}
        madeWithMarrow={false}
      />
      <OverviewHero
        actions={
          <>
            <LinkButton href={`${BASE}/proxmox-problems-and-solutions`} icon="right-arrow">
              Start with Proxmox NAT
            </LinkButton>
            <LinkButton href="/docs/labs/my-homelab" variant="secondary">
              My Homelab Architecture
            </LinkButton>
          </>
        }
      />
      <OverviewStory steps={STORY} />
      <div className="not-prose">
        <OverviewHeading>Proxmox, EVE-NG & Cisco CML</OverviewHeading>
        <OverviewGrid items={HYPERVISOR_AND_EMULATORS} />
        <OverviewHeading>Self-Hosted Services & Linux</OverviewHeading>
        <OverviewGrid items={SERVICES_AND_LINUX} />
      </div>
    </>
  );
}
