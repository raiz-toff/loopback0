#!/usr/bin/env node
/**
 * Privacy & Homelab Leak Guard (`npm run privacy:check` and `.githooks/pre-commit`).
 *
 * Scans staged files (`--staged`) or all git-tracked files for:
 *   1. Secret tokens, private keys, `.env` files, and committed resume files.
 *   2. Private homelab addressing (`10.10.30.x`, Proxmox `:8006` on `10.x`, Tailscale `.ts.net` & CGNAT IPs).
 *   3. One-way salted SHA-256 token fingerprints (safe in public CI without revealing the private words).
 *   4. Optional local-only exact strings from gitignored `private/privacy-blocklist.json`.
 *
 * Matched values are redacted in error output so terminal and CI logs never leak them either.
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const STAGED_ONLY = process.argv.includes('--staged');
const HASH_SALT = 'loopback0-privacy-v1:';

// Salted SHA-256 fingerprints of private SSIDs / identifiers (reveals nothing in the public repo).
const BLOCKED_TOKEN_HASHES = new Set([
  'e1d895e6c7fad38d2bd6263e42b94e559201727df0c39049b9396b0aac3310bd',
  'bad3ee4976e080205cc659420a8b213399f459b99c6c537cc437f6a8e61f4aaf',
]);

const FORBIDDEN_PATH_PATTERNS = [
  {
    label: 'Environment secret file',
    test: (filePath) => /(^|\/)\.env(\..+)?$/.test(filePath) && !filePath.endsWith('.env.example'),
  },
  {
    label: 'Resume document in public repo (keep resumes in gitignored /private/)',
    test: (filePath) => /(^|\/)[^\n/]*resume[^\n/]*\.(pdf|docx?)$/i.test(filePath),
  },
];

const CONTENT_PATTERNS = [
  {
    label: 'Private PEM key block',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |PGP |DSA |)?PRIVATE KEY-----/g,
  },
  {
    label: 'GitHub personal access token',
    regex: /\b(?:ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/g,
  },
  {
    label: 'Google OAuth client secret',
    regex: /\bGOCSPX-[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    label: 'API secret key (OpenAI / Anthropic / Resend / AWS)',
    regex: /\b(?:sk-ant-[A-Za-z0-9_-]{20,}|sk-proj-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16})\b/g,
  },
  {
    label: 'Tailscale MagicDNS hostname (.ts.net)',
    regex: /\b[a-z0-9][a-z0-9-]{1,62}\.tail[a-z0-9-]+\.ts\.net\b/gi,
  },
  {
    label: 'Tailscale private CGNAT IP (100.64.0.0/10)',
    regex: /\b(?!100\.64\.0\.0\/10)100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
  },
  {
    label: 'Homelab internal service host IP (10.10.30.1-254)',
    regex: /\b10\.10\.30\.(?:25[0-4]|2[0-4]\d|1\d\d|[1-9]\d|[1-9])\b/g,
  },
  {
    label: 'Internal Proxmox management URL (10.x.x.x:8006)',
    regex: /https?:\/\/10\.(?:\d{1,3}\.){2}\d{1,3}:8006\b/g,
  },
];

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.mp4',
  '.webm',
  '.mp3',
  '.wav',
  '.pdf',
  '.zip',
  '.pkt',
]);

function redact(value) {
  const s = String(value);
  if (s.length <= 4) return '***';
  return `${s.slice(0, 3)}***${s.slice(-1)} (len=${s.length})`;
}

function loadLocalBlocklist() {
  const blocklistPath = path.join(ROOT, 'private/privacy-blocklist.json');
  if (!fs.existsSync(blocklistPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(blocklistPath, 'utf8'));
    if (!Array.isArray(parsed.blockedLiterals)) return [];
    return parsed.blockedLiterals
      .filter((item) => typeof item === 'string' && item.trim().length >= 3)
      .map((item) => item.trim());
  } catch (err) {
    console.error(`[privacy:check] Failed to parse private/privacy-blocklist.json: ${err.message}`);
    process.exit(1);
  }
}

function listCandidateFiles() {
  const args = STAGED_ONLY
    ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']
    : ['ls-files', '-z'];
  const out = execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return out.split('\0').filter(Boolean);
}

function readCandidateText(relPath) {
  if (STAGED_ONLY) {
    return execFileSync('git', ['show', `:${relPath}`], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
  }
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) return null;
  return fs.readFileSync(abs, 'utf8');
}

function scanText(relPath, text, localLiterals) {
  const findings = [];
  const lines = text.split('\n');
  const loweredLiterals = localLiterals.map((lit) => ({ raw: lit, lower: lit.toLowerCase() }));

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('privacy-check-ignore')) continue;

    for (const rule of CONTENT_PATTERNS) {
      rule.regex.lastIndex = 0;
      let match;
      while ((match = rule.regex.exec(line)) !== null) {
        findings.push({
          file: relPath,
          line: i + 1,
          label: rule.label,
          preview: redact(match[0]),
        });
      }
    }

    // Check salted SHA-256 token hashes (case-insensitive alphanumeric identifiers).
    const tokens = line.match(/[A-Za-z0-9_.-]{5,64}/g);
    if (tokens) {
      for (const tok of tokens) {
        const digest = crypto
          .createHash('sha256')
          .update(HASH_SALT + tok.toLowerCase())
          .digest('hex');
        if (BLOCKED_TOKEN_HASHES.has(digest)) {
          findings.push({
            file: relPath,
            line: i + 1,
            label: 'Blocked private identifier (SSID / hostname hash match)',
            preview: redact(tok),
          });
        }
      }
    }

    // Check local gitignored private/privacy-blocklist.json exact substrings.
    if (loweredLiterals.length > 0) {
      const lowerLine = line.toLowerCase();
      for (const lit of loweredLiterals) {
        if (lowerLine.includes(lit.lower)) {
          findings.push({
            file: relPath,
            line: i + 1,
            label: 'Blocked literal from private/privacy-blocklist.json',
            preview: redact(lit.raw),
          });
        }
      }
    }
  }

  return findings;
}

function main() {
  const files = listCandidateFiles();
  const localLiterals = loadLocalBlocklist();
  const findings = [];

  for (const relPath of files) {
    // Skip checking this script's own regex comments if needed, though none match themselves.
    if (relPath === 'scripts/check-privacy.mjs') continue;

    for (const pathRule of FORBIDDEN_PATH_PATTERNS) {
      if (pathRule.test(relPath)) {
        findings.push({
          file: relPath,
          line: 1,
          label: pathRule.label,
          preview: relPath,
        });
      }
    }

    const ext = path.extname(relPath).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) continue;

    let text;
    try {
      text = readCandidateText(relPath);
    } catch {
      continue;
    }
    if (typeof text !== 'string' || text.includes('\0')) continue;

    findings.push(...scanText(relPath, text, localLiterals));
  }

  if (findings.length > 0) {
    console.error(`\n✖ Privacy & leak check failed (${findings.length} violation${findings.length === 1 ? '' : 's'}):`);
    for (const f of findings) {
      console.error(`  - ${f.file}:${f.line} — ${f.label} [${f.preview}]`);
    }
    console.error(
      '\nMove unredacted notes to gitignored `content/private/` or `private/`, or replace real SSIDs/IPs with lab placeholders (`Lab-WiFi`, `ISP-Router`, `192.168.30.x`).\n',
    );
    process.exit(1);
  }

  console.log(
    `✓ Privacy check passed (${files.length} ${STAGED_ONLY ? 'staged' : 'tracked'} files scanned, 0 leaks)`,
  );
}

main();
