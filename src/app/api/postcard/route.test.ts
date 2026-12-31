import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SketchPayload } from "@/lib/postcard-sketch";
import { encodeSketchToken } from "@/lib/postcard-sketch-codec";
import { POST, __resetPostcardRateLimitForTests } from "./route";
import { GET as getSketchSvg } from "./sketch/route";

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {}
): Request {
  return new Request("http://localhost:3000/api/postcard", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "x-postcard-request": "1",
      "x-forwarded-for": "203.0.113.10",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  __resetPostcardRateLimitForTests();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/postcard", () => {
  it("rejects requests missing same-origin marker header with 403", async () => {
    const res = await POST(
      new Request("http://localhost:3000/api/postcard", {
        method: "POST",
        body: JSON.stringify({ message: "hello" }),
      })
    );
    expect(res.status).toBe(403);
  });

  it("rejects empty or >140 character messages with 400", async () => {
    vi.stubEnv("POSTCARD_GITHUB_TOKEN", "ghp_test_token");

    const emptyRes = await POST(makeRequest({ message: "   " }));
    expect(emptyRes.status).toBe(400);

    const longRes = await POST(makeRequest({ message: "a".repeat(141) }));
    expect(longRes.status).toBe(400);
  });

  it("silently drops honeypot submissions without calling GitHub", async () => {
    vi.stubEnv("POSTCARD_GITHUB_TOKEN", "ghp_test_token");
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await POST(
      makeRequest({ message: "spam message", website: "https://spam.example" })
    );
    expect(res.status).toBe(200);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns 503 when no GitHub token is configured", async () => {
    vi.stubEnv("POSTCARD_GITHUB_TOKEN", "");
    vi.stubEnv("GITHUB_TOKEN", "");

    const res = await POST(makeRequest({ message: "Hello from Kathmandu!" }));
    expect(res.status).toBe(503);
  });

  it("creates a private GitHub issue and neutralizes @mentions", async () => {
    vi.stubEnv("POSTCARD_GITHUB_TOKEN", "ghp_fine_grained");
    vi.stubEnv(
      "POSTCARD_GITHUB_REPO",
      "https://github.com/raiz-toff/Portfolio-Cardsandaccessories.git"
    );

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ number: 1 }), { status: 201 }));

    const res = await POST(
      makeRequest(
        {
          message: "Loved the CCNA notes @raiz-toff <script>alert(1)</script>",
          from: "Kathmandu",
          route: "KTM → MRS → LON → YYZ",
          distanceKm: 12450,
          estimatedMs: 142,
        },
        {
          "x-vercel-ip-city": "Kathmandu",
          "x-vercel-ip-country": "NP",
        }
      )
    );

    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe(
      "https://api.github.com/repos/raiz-toff/Portfolio-Cardsandaccessories/issues"
    );
    const sent = JSON.parse(String(init?.body)) as {
      title: string;
      body: string;
      labels: string[];
    };
    expect(sent.title).toContain("Postcard from Kathmandu:");
    expect(sent.labels).toEqual(["postcard"]);
    expect(sent.body).toContain("@\u200Braiz-toff");
    expect(sent.body).toContain("&lt;script&gt;");
    expect(sent.body).toContain("KTM → MRS → LON → YYZ");
    expect(sent.body).toContain("Kathmandu, NP");
    expect(sent.body).not.toContain("203.0.113.10");
  });

  it("tags reply-requested issues and formats 1-click mailto reply links when sender leaves contact info", async () => {
    vi.stubEnv("POSTCARD_GITHUB_TOKEN", "ghp_fine_grained");
    vi.stubEnv("POSTCARD_GITHUB_REPO", "raiz-toff/Portfolio-Cardsandaccessories");

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ number: 2 }), { status: 201 }));

    const res = await POST(
      makeRequest({
        message: "Hiring a network tech in Mississauga — let's talk!",
        from: "Toronto",
        senderName: "Alex Mercer",
        replyTo: "alex@example.com",
        route: "LOC → YYZ",
      })
    );

    expect(res.status).toBe(200);
    const [, init] = fetchSpy.mock.calls[0]!;
    const sent = JSON.parse(String(init?.body)) as {
      title: string;
      body: string;
      labels: string[];
    };
    expect(sent.title).toContain("[Reply] Alex Mercer (Toronto):");
    expect(sent.labels).toEqual(["postcard", "reply-requested"]);
    expect(sent.body).toContain("[alex@example.com](mailto:alex@example.com)");
    expect(sent.body).toContain("| **Name** | Alex Mercer |");
    // Private replyTo must NEVER appear inside the shareable Wall card JSON block
    const jsonBlock = sent.body.split("```json")[1]?.split("```")[0] ?? "";
    expect(jsonBlock).not.toContain("alex@example.com");
    expect(JSON.parse(jsonBlock)).toMatchObject({
      from: "Toronto",
      name: "Alex Mercer",
    });
  });

  it("uploads handwritten PNG directly via Contents API and serves PNG/SVG via /api/postcard/sketch", async () => {
    vi.stubEnv("POSTCARD_GITHUB_TOKEN", "ghp_fine_grained");
    vi.stubEnv("POSTCARD_GITHUB_REPO", "raiz-toff/Portfolio-Cardsandaccessories");

    // Warm up next/og WASM before mocking global fetch so renderPostcardPngBase64 succeeds
    const sketch: SketchPayload = {
      w: 300,
      h: 112,
      strokes: [
        [
          [20, 40],
          [65, 25],
          [110, 55],
        ],
      ],
    };
    const token = encodeSketchToken(sketch);
    const warmPng = getSketchSvg(
      new Request(`http://localhost:3000/api/postcard/sketch?d=${token}`)
    );
    expect(warmPng.status).toBe(200);
    const pngBytes = new Uint8Array(await warmPng.arrayBuffer());
    expect(pngBytes[0]).toBe(0x89); // PNG magic byte

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        new Response(JSON.stringify({ number: 3 }), { status: 201 })
      );

    const res = await POST(
      makeRequest({
        message: "",
        from: "Kyoto",
        route: "KIX → TYO → SEA → YYZ",
        sketch,
      })
    );

    expect(res.status).toBe(200);
    // 1) PUT .png, 2) PUT .json, 3) POST /issues
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(String(fetchSpy.mock.calls[0]![0])).toMatch(
      /^https:\/\/api\.github\.com\/repos\/raiz-toff\/Portfolio-Cardsandaccessories\/contents\/cards\/.*\.png$/
    );

    const [, issueInit] = fetchSpy.mock.calls[2]!;
    const sent = JSON.parse(String(issueInit?.body)) as {
      title: string;
      body: string;
      labels: string[];
    };
    expect(sent.labels).toEqual(["postcard", "handwritten"]);
    expect(sent.title).toContain('Postcard from Kyoto: "handwritten card"');
    expect(sent.body).toMatch(
      /!\[Handwritten postcard\]\(https:\/\/github\.com\/raiz-toff\/Portfolio-Cardsandaccessories\/blob\/main\/cards\/.*\.png\?raw=true\)/
    );

    vi.restoreAllMocks();

    const svgRes = getSketchSvg(
      new Request(`http://localhost:3000/api/postcard/sketch?d=${token}&format=svg`)
    );
    expect(svgRes.status).toBe(200);
    expect(svgRes.headers.get("content-type")).toContain("image/svg+xml");
  });

  it("dispatches to Google Apps Script email webhook when POSTCARD_WEBHOOK_URL is configured", async () => {
    vi.stubEnv("POSTCARD_GITHUB_TOKEN", "ghp_fine_grained");
    vi.stubEnv("POSTCARD_GITHUB_REPO", "raiz-toff/Portfolio-Cardsandaccessories");
    vi.stubEnv(
      "POSTCARD_WEBHOOK_URL",
      "https://script.google.com/macros/s/AKfycb_test_deployment/exec"
    );

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        new Response(
          JSON.stringify({
            number: 9,
            html_url: "https://github.com/raiz-toff/Portfolio-Cardsandaccessories/issues/9",
          }),
          { status: 201 }
        )
      );

    const res = await POST(
      makeRequest({
        message: "Hey Raj!",
        from: "Toronto",
        replyTo: "visitor@example.com",
        route: "LOC → YYZ",
      })
    );

    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const [webhookCallUrl, webhookInit] = fetchSpy.mock.calls[1]!;
    expect(webhookCallUrl).toBe(
      "https://script.google.com/macros/s/AKfycb_test_deployment/exec"
    );
    const webhookBody = JSON.parse(String(webhookInit?.body)) as {
      replyEmail: string;
      message: string;
      htmlBody: string;
      textBody: string;
    };
    expect(webhookBody.replyEmail).toBe("visitor@example.com");
    expect(webhookBody.message).toBe("Hey Raj!");
    expect(webhookBody.htmlBody).toContain("Postcard from Toronto");
    expect(webhookBody.htmlBody).toContain("reply requested");
    expect(webhookBody.htmlBody).toContain("mailto:visitor@example.com");
    expect(webhookBody.textBody).toContain("Reply to: visitor@example.com");
  });

  it("rate-limits the 4th postcard from the same IP within 10 minutes", async () => {
    vi.stubEnv("POSTCARD_GITHUB_TOKEN", "ghp_fine_grained");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ number: 1 }), { status: 201 })
    );

    for (let i = 0; i < 3; i++) {
      const ok = await POST(makeRequest({ message: `Note ${i}` }));
      expect(ok.status).toBe(200);
    }

    const blocked = await POST(makeRequest({ message: "Note 4" }));
    expect(blocked.status).toBe(429);
  });
});
