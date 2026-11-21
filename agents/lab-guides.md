# Lab guides

Rules for every lab guide: a page under `content/docs/labs/` or `content/docs/ccna-labs/` that walks through one lab. Overview pages (a folder's `index.mdx` that lists other pages) are not lab guides; `AGENTS.md` covers them.

The model to copy is `content/docs/labs/vlan-labs/access-vlan.mdx`.

One page under `labs/` is **not** a lab guide: `content/docs/labs/my-homelab/index.mdx`. It shares the owner's home lab; it does not teach a procedure. See "The home lab page" at the end of this file.

## The owner's choices

Rajkumar decided these. Do not change them without asking him.

| Date | Choice |
| --- | --- |
| 2026-11-21 | Lab guides follow the layout of a Cisco configuration guide. An engineer must find each part in the place they expect. |
| 2026-11-21 | Small details that an engineer recognises are welcome. New site features for labs are not. This is a portfolio, not a learning site. |
| 2026-11-21 | A lab guide has no conclusion and no summary. It ends with the last useful thing. |
| 2026-11-21 | Each numbered step is a button that the reader can tick (`LabSteps`). Write steps so that each one is a single action. |
| 2026-11-21 | Lab guides show reading progress as the conductor stripe. Overview pages do not. |
| 2026-11-21 | No breadcrumb trail. The one parent link above the title is sufficient. |
| 2026-11-21 | The home lab page is a share, not a lab. "That doesn't need to be like cisco lab i am just sharing". Write it the way people share their labs. |
| 2026-11-21 | The home lab page must read as a person sharing a lab, not as generated text. "the way things are written it not normal human being sharing lab ... its like AI writing". |
| 2026-11-21 | The home lab page does not list the remote-access methods that failed before Tailscale. "no need to write those how many attempt failed". |
| 2026-11-21 | The home lab page stays private about the network: no IP addresses, host names, Wi-Fi names, upstream or ISP details, personal applications or open security findings. |

## The layout

Use these `##` sections in this order. Omit a section only where this table permits it.

| Order | Heading | Contents | Required |
| --- | --- | --- | --- |
| 1 | `## Before you begin` | What the lab ran on and what the reader needs | Yes |
| 2 | `## Lab objectives` | Results the description does not state | No |
| 3 | `## Topology and addressing` | One table of devices, ports and addresses. Name it `## Topology` when the lab has no addresses | Yes |
| 4 | `## Configure <thing>` | The numbered steps | Yes |
| 5 | `## Verify` | Commands, expected output and results | Yes |
| 6 | `## Troubleshoot` | Symptoms and the check for each | Yes |

A long lab can have more than one `## Configure <thing>` section, or `## Task 1: <thing>` sections, between sections 3 and 5. Keep the other sections in their order.

When a later task replaces the work of an earlier task, verify each task before the next one. End each task with a `### Verify task <n>` subsection, and omit the page-level `## Verify`. Example: `content/docs/labs/vlan-labs/intervlan-routing.mdx`.

### 1. Before you begin

- Write a bullet list. Start each bullet with a bold label: **Platform:**, **Hosts:**, **Cabling:**, **Software:**, **Access:**.
- State the platform truthfully. A lab that ran in Cisco Packet Tracer, CML or EVE-NG says so. Never write a simulator lab as real hardware.
- Give a model or a software version only when the lab's text, output or screenshots show it. Do not guess.

### 2. Lab objectives

- Follow the rule in `AGENTS.md`: list only results that the description does not state.
- Do not list setup work here. Cabling and prerequisites go in **Before you begin**.

### 3. Topology and addressing

- Use one table. Typical columns: Device, port or interface, VLAN, IP address.
- Include only columns for which every value is known.
- Use the same device, VLAN and interface names in every section of the page.
- Put a fact that explains the design in a `> **Note:**` below the table.
- Take the devices, ports and addresses from the lab's own sources: its screenshots, its topology picture and its Marrow file in `tools/Marrow/input/`. Read `tools/Marrow/` only; never push it.

### 4. Configure

- Write one ordered list. Start every item with `1.` so that the steps number 1, 2, 3 and the tick marks stay in order.
- Write one imperative sentence for each step. Then show the commands.
- Indent the code block three spaces, so that it stays inside its step.
- Show true prompts. Show each mode change and each `exit`. Never show a prompt that the device does not print at that point.
- Use a `bash` fence for commands that the reader types.

### 5. Verify

- For each check, write the step, then the command, then a line that starts with `Expected output:` or `Expected result:`. The line tells the reader what to look for.
- Put device output in a `text` fence. Never label output as `json` or `bash`.
- Put results that repeat (pings, reachability) in one table of four columns or fewer, so that it fits a phone.
- Show one screenshot for each different outcome. Do not show one screenshot for each test.

### 6. Troubleshoot

- Write two to four bullets. Start each with the symptom in bold, then give the check.
- Write only checks that are true for the platform in the lab. Test the claim against how the command behaves. Example: a port that is shut down still appears in `show vlan brief`.

### The end of the page

- Do not write `## Conclusion`, a summary or a second results table.
- End with the last useful thing, normally the last troubleshooting line.
- Link to lab files only where the file exists. Open the link first. Put the link in **Before you begin**.

## Labs that are not CLI labs

The six sections stay. Two kinds of lab change how sections 4 and 5 look.

### GUI labs (Windows Server wizards and consoles)

- Name each stage `## Task <n>: <thing>`.
- Write one step for each screen or click. Put UI names in bold.
- A screenshot for each wizard screen is correct here. The screenshots are the steps.
- State every value that the reader types: the domain name, the address range, the OU name. Read each value from the screenshot.
- When the lab has addresses or settings, put them in one two-column table under `## Topology and addressing`.

### Script labs (PowerShell)

- Replace `## Configure <thing>` with `## Script`, then `## Run the script`.
- Under `## Script`, write one or two sentences that say what the script does. Then show the whole script in one `powershell` fence. Do not change the script.
- Under `## Run the script`, write the numbered steps.
- Under `## Troubleshoot`, state the limits of the script that you can prove from its code.

## Do not use

- A cover image that shows only a vendor logo or a product splash screen. It proves nothing about the lab.
- Inline `<style>` blocks or hand-written HTML. Use Markdown and the registered components.

## Checks before you finish

1. Read every name in the tables against the configuration. A VLAN, device or interface that the lab does not configure is an error.
1. When the lab itself has an error, write the correct step and tell the owner what was wrong. Do not copy the error into the guide.
2. Find duplicates: the same test twice, or two tables with the same results.
3. Read each prompt against the command before it.
4. Open the page at phone width. Every table must fit without a sideways scroll, except device output.
5. Run `npm run lint` and `npm run types:check`.

## Writing standard

Lab guides use Category A in `AGENTS.md` (Simplified Technical English and the Cisco style guide): imperative sentences of 20 words or fewer, bold for UI elements, backticks for addresses and interface names.

## The home lab page

`content/docs/labs/my-homelab/index.mdx` is a write-up of the owner's own lab. Do not give it the six lab sections.

- Write it as a builder's write-up, Category E in `AGENTS.md`: first person, real numbers, no closing lesson.
- Write it the way a person tells it. The owner rejected an earlier version: "its like AI writing". Do not use bullets that start with a bold sentence. Do not write lists of three matching items. Do not make every paragraph the same size. Use contractions and plain sentences, and let some be short.
- Use a few plain section names: Hardware, Network, What runs on it, What went wrong. Do not put a heading over a section of only a few sentences; fold it into its neighbour.
- Use the owner's own sentences where he has given them. Do not invent a feeling or an opinion for him.
- Check the draft with the `no-ai-slop` skill when it is installed (`.agents/skills/no-ai-slop`, added with `npx skills add petergyang/no-ai-slop`). Run its detect mode, then its `eval.md` checks.
- Use tables for hardware, VLANs and guests. Do not use numbered lists; a numbered list on a labs page becomes tick-off steps.
- Take every fact from the private sources on the server, `~/vlan4096-migrate/homelab.v1.1.yaml` and `~/vlan4096-current/network.yml`, or ask the owner's vlan4096 agent. Never commit those files.
- Before you publish, scan the page and `public/projects/network-map/my-homelab.html` for the private items in the choices table. The public diagram is built from `tools/Marrow/input/my-homelab.yaml`, which holds no addresses.
