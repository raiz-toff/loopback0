#!/usr/bin/env node
import http from "node:http";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

/**
 * One-time helper to generate `GOOGLE_DRIVE_REFRESH_TOKEN` locally OR over SSH.
 *
 * Works in both setups:
 * - Local / SSH port-forwarded (`-L 3456:localhost:3456`): catches the callback automatically.
 * - Remote SSH without port forwarding: after approving in your browser, your browser lands on
 *   `http://localhost:3456/callback?code=...` ("This site can't be reached") — just copy that
 *   full URL from your browser's address bar and paste it into the terminal prompt!
 */

const PORT = 3456;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;
const SCOPE = "https://www.googleapis.com/auth/drive.readonly";

function extractCode(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.includes("code=")) {
    try {
      const url = new URL(
        trimmed.startsWith("http") ? trimmed : `http://localhost/${trimmed}`,
      );
      return url.searchParams.get("code");
    } catch {
      const match = trimmed.match(/[?&]code=([^&\s]+)/);
      return match ? decodeURIComponent(match[1]) : null;
    }
  }
  return trimmed;
}

async function main() {
  const rl = readline.createInterface({ input, output });

  console.log("\n── Google Drive Private Gallery OAuth Setup (Local & SSH) ──\n");
  console.log("In Google Cloud Console -> Google Auth Platform -> Clients:");
  console.log("  1. Web application OAuth client");
  console.log(`  2. Authorized redirect URI: ${REDIRECT_URI}\n`);

  const clientId = (
    process.env.GOOGLE_DRIVE_CLIENT_ID ||
    (await rl.question("Paste GOOGLE_DRIVE_CLIENT_ID: "))
  ).trim();
  const clientSecret = (
    process.env.GOOGLE_DRIVE_CLIENT_SECRET ||
    (await rl.question("Paste GOOGLE_DRIVE_CLIENT_SECRET: "))
  ).trim();

  if (!clientId || !clientSecret) {
    rl.close();
    console.error("\n✖ Both client ID and client secret are required.");
    process.exit(1);
  }

  const authParams = new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`;
  console.log("\n1. Open this URL in the browser on your computer and click Continue:\n");
  console.log(`  ${authUrl}\n`);
  console.log(
    "2. Over SSH, your browser will redirect to `http://localhost:3456/callback?code=...`",
  );
  console.log(
    "   (even if the browser says \"This site can't be reached\", the URL bar has the code!).",
  );

  let server;
  const serverPromise = new Promise((resolve) => {
    server = http.createServer((req, res) => {
      if (!req.url?.startsWith("/callback")) {
        res.writeHead(404).end("Not found");
        return;
      }
      const url = new URL(req.url, `http://localhost:${PORT}`);
      const authCode = url.searchParams.get("code");
      if (authCode) {
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Google Drive authorized! Check your terminal.");
        resolve(authCode);
      } else {
        res.writeHead(400).end("Missing code");
      }
    });
    server.on("error", () => {
      // Port busy — manual paste still works
    });
    server.listen(PORT);
  });

  const pastePromise = rl
    .question("\nPaste the full `http://localhost:3456/callback?code=...` URL here: ")
    .then((answer) => extractCode(answer));

  const code = await Promise.race([serverPromise, pastePromise]);
  rl.close();
  server?.close();

  if (!code) {
    console.error("\n✖ Could not find an authorization code in the pasted URL.");
    process.exit(1);
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.refresh_token) {
    console.error("\n✖ Token exchange failed:", tokenData);
    process.exit(1);
  }

  console.log("\n✓ Success! Add these to .env.local and Vercel Environment Variables:\n");
  console.log(
    "GALLERY_DRIVE_FOLDER_ID=https://drive.google.com/drive/folders/YOUR_FOLDER_ID",
  );
  console.log(`GOOGLE_DRIVE_CLIENT_ID=${clientId}`);
  console.log(`GOOGLE_DRIVE_CLIENT_SECRET=${clientSecret}`);
  console.log(`GOOGLE_DRIVE_REFRESH_TOKEN=${tokenData.refresh_token}\n`);
}

main().catch((err) => {
  console.error("\n✖ Error:", err.message);
  process.exit(1);
});
