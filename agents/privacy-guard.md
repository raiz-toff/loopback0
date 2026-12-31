# Privacy and homelab leak guard

Rules and tooling that stop private Wi-Fi SSIDs, internal homelab management IPs, Tailscale addresses, resumes, phone numbers, home addresses, and API tokens from ever entering this public repository — including inside `draft: true` Obsidian notes.

## The owner's choices

Rajkumar decided these. Do not weaken or bypass them.

| Date | Choice |
| --- | --- |
| 2026-11-21 | Public repo stays private about the home network: no real management IP addresses, host names, Wi-Fi SSIDs, upstream/ISP router names, phone numbers, street addresses, or resumes. |
| 2026-12-31 | Automated pre-commit and CI privacy gate (`scripts/check-privacy.mjs` + `.githooks/pre-commit`) blocks leaks before `git commit` — even inside `draft: true` Markdown notes. Never hardcode plain-text private strings inside tracked scanner code; keep exact local strings in gitignored `private/privacy-blocklist.json`. |

## How the three layers work

1. **Obsidian safe-scratch folders (`.gitignore`):**
   - `/private/` (repo root) and `/content/private/` (inside the Obsidian vault) — plus any folder prefixed `private-` under `content/` (for example `content/docs/labs/private-mdm-notes/`) — are gitignored.
   - Put raw, unredacted homelab notes there while building a lab. Move a note into a public `content/docs/` folder only after replacing real SSIDs and management IPs with lab placeholders (`Lab-WiFi`, `ISP-Router`, `192.168.30.x`).
2. **Local exact-string blocklist (`private/privacy-blocklist.json`):**
   - Lives inside gitignored `/private/` so the blocklist itself never leaks private SSIDs, phone numbers, or street names to GitHub.
   - Add any new Wi-Fi SSID, phone number, street name, or internal hostname to `"blockedLiterals"` in `private/privacy-blocklist.json`.
3. **Git `pre-commit` hook & CI (`scripts/check-privacy.mjs`):**
   - `.githooks/pre-commit` (installed automatically by `npm install` via `git config core.hooksPath .githooks`) runs `node scripts/check-privacy.mjs --staged` on every `git commit`.
   - `npm run lint` (and `.github/workflows/ci.yml`) runs `npm run privacy:check` across every tracked file in the repository, checking secret patterns, `.env` files, resume PDFs, Tailscale `.ts.net` / `100.64.0.0/10` addresses, homelab `10.10.30.x` / `:8006` URLs, salted SHA-256 token fingerprints, and `private/privacy-blocklist.json`.
   - Matched values are redacted in terminal output so error logs never echo the secret either.
