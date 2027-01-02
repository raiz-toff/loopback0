export interface TopologySummary {
  /** Short human description of what the interactive diagram depicts. */
  summary: string;
  /** Key hardware or virtual nodes rendered in the topology. */
  devices: string[];
  /** Networks, VLANs, or discovery protocols modeled in the diagram. */
  segments: string[];
}

/**
 * Crawlable, zero-PII summaries for standalone Marrow topology embeds under
 * `/projects/network-map/*.html`. Used both as semantic HTML fallback inside
 * `<Topology />` and in Markdown outputs for AI agents (`getLLMText`).
 *
 * Note: `my-homelab.html` intentionally carries zero IP addresses, CIDRs,
 * hostnames, or Wi-Fi SSIDs (see `agents/lab-guides.md`).
 */
export const TOPOLOGY_SUMMARIES: Record<string, TopologySummary> = {
  '/projects/network-map/my-homelab.html': {
    summary:
      'Four-VLAN home lab behind a MikroTik hAP ax2 wireless/NAT gateway, with inter-VLAN routing and DHCP on a Cisco Catalyst 3560-CX Layer 3 core switch and 11 VMs/containers on a Proxmox VE 9.1 host.',
    devices: [
      'MikroTik hAP ax2 (RouterOS 7 gateway, NAT, lab Wi-Fi)',
      'Cisco Catalyst 3560-CX WS-C3560CX-8PC-S (Layer 3 SVIs, DHCP)',
      'Proxmox VE 9.1 hypervisor (802.1Q trunk on Gi0/8 carrying VLANs 10, 30, 40)',
      'VLAN 20 workstations (Laptop, Desktop)',
      'VLAN 30 services (AdGuard Home, Nginx Proxy Manager, Prometheus & Grafana, NetBox, Tailscale subnet router, CouchDB, GitLab CE, Dev VM, Docker Application Host)',
      'VLAN 40 lab emulators (EVE-NG, Cisco CML)',
    ],
    segments: ['VLAN 10 Core', 'VLAN 20 Users', 'VLAN 30 Servers', 'VLAN 40 Labs', 'Tailscale remote overlay'],
  },
  '/projects/network-map/multivendor.html': {
    summary:
      'Five-node Cisco CML topology bridging a Cisco CDP domain and a multi-vendor LLDP domain across 8 Ethernet links, including two one-way LLDP transmit boundaries.',
    devices: [
      'Router1 (Cisco IOL: CDP on Et0/1-2, one-way LLDP TX on Et0/3)',
      'Router2 (Boundary Cisco IOL: CDP on Et0/0 & Et0/2, two-way LLDP on Et0/1 & Et0/3)',
      'Switch1 (Cisco IOL-L2: CDP on Et0/0-1, one-way LLDP RX on Et0/2)',
      'Switch2 (Multi-vendor L2: two-way LLDP on Et0/0-1, one-way LLDP RX on Et0/3)',
      'Router3 (Multi-vendor router: two-way LLDP on Et0/0 & Et0/3, one-way LLDP TX on Et0/2)',
    ],
    segments: ['CDP (two-way Cisco zone)', 'LLDP (two-way multi-vendor zone)', 'LLDP (one-way boundary links)'],
  },
  '/projects/network-map/ROAS.html': {
    summary:
      'Small-office Router-on-a-Stick topology with a Cisco IOL router (IOS XE 17.16), a Cisco IOL-L2 managed switch with sticky MAC port security and PortFast, a central Dnsmasq DHCP/DNS server, and 12 Alpine Linux 3.21 desktops across 3 department VLANs.',
    devices: [
      'Router1 (Cisco IOL: 802.1Q subinterfaces Et0/0.10, Et0/0.20, Et0/0.30 with ip helper-address 192.168.10.34, Et0/0.99 native)',
      'ManagedSwitch (Cisco IOL-L2: trunk Et3/0, sticky MAC port security on access ports, PortFast on IT ports)',
      'dnsmasq-0 (Central DHCP + DNS container in VLAN 30 at 192.168.10.34)',
      '12 Alpine Linux 3.21 desktops (4 HR, 6 Sales, 2 IT Support)',
    ],
    segments: [
      'VLAN 10 HR_DATA (192.168.10.0/28)',
      'VLAN 20 SALES_DATA (192.168.10.16/28)',
      'VLAN 30 IT_MGMT (192.168.10.32/28)',
      'VLAN 99 NATIVE (192.168.10.48/28)',
    ],
  },
  '/projects/network-map/vlanlabconfig.html': {
    summary:
      'Single Cisco Catalyst 2960 switch splitting four hosts across two isolated Layer 2 access VLANs on 10.10.10.0/24 without a router or SVI.',
    devices: [
      'Switch0 (Cisco Catalyst 2960: Fa0/1-2 in VLAN 10, Fa0/3-4 in VLAN 20, unused ports shut down)',
      'PC0 & PC1 (SALES hosts, 10.10.10.1-2)',
      'PC2 & PC3 (ENGINEERING hosts, 10.10.10.3-4)',
    ],
    segments: ['VLAN 10 SALES', 'VLAN 20 ENGINEERING'],
  },
  '/projects/network-map/TrunkPortConfiguration.html': {
    summary:
      'Two Cisco Catalyst 2960 switches joined by a Gigabit 802.1Q trunk (native VLAN 199) carrying VLAN 10 and VLAN 20 across eight endpoints.',
    devices: [
      'Switch0 & Switch1 (Cisco Catalyst 2960 switches trunked on Gi0/1)',
      'PC0, PC1, PC4, PC5 (VLAN 10 SALES hosts)',
      'PC2, PC3, PC6, PC7 (VLAN 20 ENGINEERING hosts)',
    ],
    segments: ['VLAN 10 SALES (10.10.10.0/24)', 'VLAN 20 ENGINEERING (10.10.10.0/24)', 'VLAN 199 NATIVE'],
  },
  '/projects/network-map/inter_vlan_lab.html': {
    summary:
      'Three-switch VTP domain (Server, Transparent, Client) connected to Router R1 comparing dedicated per-VLAN router interfaces against 802.1Q Router-on-a-Stick subinterfaces.',
    devices: [
      'R1 (Cisco 2911 router: Fa0/0.10 & Fa0/0.20 802.1Q subinterfaces)',
      'SW1 (Catalyst 2960 VTP Server), SW2 (Catalyst 3560 VTP Transparent), SW3 (Catalyst 2960 VTP Client)',
      'ENG1, ENG2, ENG3 (VLAN 10 hosts) and SALES1, SALES2, SALES3 (VLAN 20 hosts)',
    ],
    segments: ['VLAN 10 ENG (10.10.10.0/24)', 'VLAN 20 SALES (10.10.20.0/24)', 'VLAN 199 NATIVE'],
  },
  '/projects/network-map/campus-network.html': {
    summary:
      'Three-tier zero-touch campus fabric (14 nodes, 21 links) provisioned from an Ansible/Nornir control workstation with OSPF area 0 L3 cores, dual L3 distribution switches, and four dual-homed access switches.',
    devices: [
      'EdgeRouter & simulated ISP uplink',
      'Core1 & Core2 (Cisco L3 core HA pair with L3 LACP port-channel po1)',
      'Distribution1 & Distribution2 (L3 distribution switches hosting SVIs for VLANs 10/20/30/40)',
      'Access1-Access4 (Dual-homed L2 access switches) & Linux Ansible/Nornir workstation',
    ],
    segments: ['VLAN 10 Clients', 'VLAN 20 Services', 'VLAN 30 Voice/Aux', 'VLAN 40 Management', 'OSPF Area 0'],
  },
  '/projects/network-map/ccna-lab-1-1-device-hardening.html': {
    summary:
      'Cisco Catalyst 2960 management LAN topology hardened with RSA 2048-bit SSHv2, local AAA credentials, Vlan1 SVI (192.168.1.2/24), and an Admin-PC workstation (192.168.1.50/24).',
    devices: ['SW1 (WS-C2960-24TT-L)', 'Admin-PC (192.168.1.50/24)'],
    segments: ['VLAN 1 Management LAN (192.168.1.0/24)'],
  },
};

export function getTopologySummary(src?: string | null): TopologySummary | undefined {
  if (!src) return undefined;
  const clean = src.split('#')[0]?.split('?')[0] ?? src;
  return TOPOLOGY_SUMMARIES[clean];
}

export function formatTopologyMarkdown(src?: string | null, baseUrl?: URL): string | null {
  if (!src) return null;
  const info = getTopologySummary(src);
  const fullUrl = baseUrl ? new URL(src, baseUrl).toString() : src;
  if (!info) {
    return `## Interactive topology\n\n- Diagram: ${fullUrl}`;
  }
  return [
    '## Interactive topology (compiled with Marrow)',
    '',
    info.summary,
    '',
    `- Interactive diagram: ${fullUrl}`,
    `- Segments: ${info.segments.join(' · ')}`,
    '- Nodes:',
    ...info.devices.map((d) => `  - ${d}`),
  ].join('\n');
}
