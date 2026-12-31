import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEED_ROADMAPS } from "./seed";
import type { RoadmapSeed } from "./schema";

const revalidateTagMock = vi.fn();
const revalidatePathMock = vi.fn();

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
  revalidateTag: (...args: unknown[]) => revalidateTagMock(...args),
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

const REMOTE_SEED: RoadmapSeed = {
  updatedAt: "2026-12-10T16:00:00Z",
  roadmaps: [
    {
      id: "network-engineer",
      title: "Remote GitHub Roadmap",
      description: "Loaded live from GitHub.",
      layout: "vertical",
      updatedAt: "2026-12-10T16:00:00Z",
      items: [
        {
          id: "remote-1",
          phase: "Remote Phase",
          title: "Remote Milestone",
          status: "completed",
        },
      ],
    },
  ],
};

beforeEach(() => {
  revalidateTagMock.mockReset();
  revalidatePathMock.mockReset();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("loadRoadmaps (GitHub + Seed loader)", () => {
  it("falls back to local SEED_ROADMAPS when no env vars are configured", async () => {
    delete process.env.ROADMAP_GIST_ID;
    delete process.env.ROADMAP_GITHUB_URL;
    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
    expect(result.data).toEqual(SEED_ROADMAPS);
  });

  it("ignores whitespace-only ROADMAP_GIST_ID and ROADMAP_GITHUB_URL", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "   ");
    vi.stubEnv("ROADMAP_GITHUB_URL", "  ");
    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
  });

  it("loads valid roadmap.json from GitHub Gist when ROADMAP_GIST_ID is set", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "abc123gist");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          files: {
            "roadmap.json": { content: JSON.stringify(REMOTE_SEED) },
          },
        }),
        { status: 200 },
      ),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("github");
    expect(result.data.roadmaps[0].title).toBe("Remote GitHub Roadmap");
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.github.com/gists/abc123gist",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("sends Bearer Authorization header when GITHUB_TOKEN is provided", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "abc123gist");
    vi.stubEnv("GITHUB_TOKEN", "ghp_testtoken");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          files: {
            "roadmap.json": { content: JSON.stringify(REMOTE_SEED) },
          },
        }),
        { status: 200 },
      ),
    );

    const { loadRoadmaps } = await import("./github");
    await loadRoadmaps();
    const callInit = fetchSpy.mock.calls[0]?.[1] as {
      headers?: Record<string, string>;
    };
    expect(callInit.headers?.Authorization).toBe("Bearer ghp_testtoken");
  });

  it("omits Authorization header when GITHUB_TOKEN is not set", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "abc123gist");
    delete process.env.GITHUB_TOKEN;
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          files: {
            "roadmap.json": { content: JSON.stringify(REMOTE_SEED) },
          },
        }),
        { status: 200 },
      ),
    );

    const { loadRoadmaps } = await import("./github");
    await loadRoadmaps();
    const callInit = fetchSpy.mock.calls[0]?.[1] as {
      headers?: Record<string, string>;
    };
    expect(callInit.headers?.Authorization).toBeUndefined();
  });

  it("falls back to SEED_ROADMAPS when Gist is missing roadmap.json file", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "abc123gist");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ files: {} }), { status: 200 }),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.data).toEqual(SEED_ROADMAPS);
  });

  it("falls back to seed on Gist HTTP 404 error", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "missing-gist");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Not Found", { status: 404 }),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
    expect(result.data).toEqual(SEED_ROADMAPS);
  });

  it("falls back to seed on Gist HTTP 500 error", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "broken-gist");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Server Error", { status: 500 }),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
  });

  it("falls back to seed when Gist contains invalid JSON", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "bad-json-gist");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ files: { "roadmap.json": { content: "{broken" } } }),
        { status: 200 },
      ),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
  });

  it("falls back to seed when Gist JSON fails Zod schema validation", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "bad-schema-gist");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          files: { "roadmap.json": { content: JSON.stringify({ nope: true }) } },
        }),
        { status: 200 },
      ),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
  });

  it("falls back to seed on network rejection", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "net-err");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNRESET"));

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
  });

  it("loads valid roadmap from ROADMAP_GITHUB_URL when Gist ID is not set", async () => {
    delete process.env.ROADMAP_GIST_ID;
    vi.stubEnv(
      "ROADMAP_GITHUB_URL",
      "https://raw.githubusercontent.com/user/repo/main/roadmap.json",
    );
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(REMOTE_SEED), { status: 200 }),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("github");
    expect(result.data.roadmaps[0].items[0].id).toBe("remote-1");
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://raw.githubusercontent.com/user/repo/main/roadmap.json",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("prefers ROADMAP_GIST_ID over ROADMAP_GITHUB_URL when both are set", async () => {
    vi.stubEnv("ROADMAP_GIST_ID", "preferred-gist");
    vi.stubEnv("ROADMAP_GITHUB_URL", "https://example.com/ignored.json");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          files: { "roadmap.json": { content: JSON.stringify(REMOTE_SEED) } },
        }),
        { status: 200 },
      ),
    );

    const { loadRoadmaps } = await import("./github");
    await loadRoadmaps();
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.github.com/gists/preferred-gist",
      expect.anything(),
    );
  });

  it("falls back to seed when ROADMAP_GITHUB_URL returns HTTP 403", async () => {
    delete process.env.ROADMAP_GIST_ID;
    vi.stubEnv("ROADMAP_GITHUB_URL", "https://example.com/private.json");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Forbidden", { status: 403 }),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
  });

  it("falls back to seed when ROADMAP_GITHUB_URL returns invalid schema", async () => {
    delete process.env.ROADMAP_GIST_ID;
    vi.stubEnv("ROADMAP_GITHUB_URL", "https://example.com/bad.json");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ updatedAt: "now", roadmaps: "bad" }), {
        status: 200,
      }),
    );

    const { loadRoadmaps } = await import("./github");
    const result = await loadRoadmaps();
    expect(result.source).toBe("seed");
  });
});

describe("POST /api/roadmap/revalidate", () => {
  it("revalidates roadmap cache tag when no secret is configured", async () => {
    delete process.env.ROADMAP_REVALIDATE_SECRET;
    const { POST } = await import("@/app/api/roadmap/revalidate/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/revalidate", { method: "POST" }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ revalidated: true });
    expect(revalidateTagMock).toHaveBeenCalledWith("roadmap", "max");
  });

  it("returns 401 when secret is configured and header is missing", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "super-secret");
    const { POST } = await import("@/app/api/roadmap/revalidate/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/revalidate", { method: "POST" }),
    );
    expect(res.status).toBe(401);
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it("returns 401 when secret is configured and header does not match", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "super-secret");
    const { POST } = await import("@/app/api/roadmap/revalidate/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/revalidate", {
        method: "POST",
        headers: { "x-roadmap-secret": "wrong-secret" },
      }),
    );
    expect(res.status).toBe(401);
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it("returns 200 and revalidates when secret matches x-roadmap-secret header", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "super-secret");
    const { POST } = await import("@/app/api/roadmap/revalidate/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/revalidate", {
        method: "POST",
        headers: { "x-roadmap-secret": "super-secret" },
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ revalidated: true });
    expect(revalidateTagMock).toHaveBeenCalledWith("roadmap", "max");
  });

  it("trims whitespace around configured secret and provided header", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "  trimmed-secret  ");
    const { POST } = await import("@/app/api/roadmap/revalidate/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/revalidate", {
        method: "POST",
        headers: { "x-roadmap-secret": " trimmed-secret " },
      }),
    );
    expect(res.status).toBe(200);
    expect(revalidateTagMock).toHaveBeenCalledWith("roadmap", "max");
  });
});

describe("GET & POST /api/roadmap/save", () => {
  it("GET returns 503 when ROADMAP_REVALIDATE_SECRET is not configured", async () => {
    delete process.env.ROADMAP_REVALIDATE_SECRET;
    const { GET } = await import("@/app/api/roadmap/save/route");
    const res = await GET(new Request("http://localhost/api/roadmap/save"));
    expect(res.status).toBe(503);
  });

  it("GET returns 401 when secret does not match", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "owner-secret");
    const { GET } = await import("@/app/api/roadmap/save/route");
    const res = await GET(
      new Request("http://localhost/api/roadmap/save", {
        headers: { "x-roadmap-secret": "wrong" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("GET returns 200 when secret matches", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "owner-secret");
    const { GET } = await import("@/app/api/roadmap/save/route");
    const res = await GET(
      new Request("http://localhost/api/roadmap/save", {
        headers: { "x-roadmap-secret": "owner-secret" },
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ authenticated: true });
  });

  it("POST returns 401 on wrong secret without touching GitHub", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "owner-secret");
    vi.stubEnv("ROADMAP_GIST_ID", "gist-1");
    vi.stubEnv("GITHUB_TOKEN", "ghp_123");
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const { POST } = await import("@/app/api/roadmap/save/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/save", {
        method: "POST",
        headers: { "x-roadmap-secret": "nope" },
        body: JSON.stringify(REMOTE_SEED),
      }),
    );
    expect(res.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("POST returns 503 when Gist ID or GITHUB_TOKEN is missing", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "owner-secret");
    delete process.env.ROADMAP_GIST_ID;
    delete process.env.GITHUB_TOKEN;

    const { POST } = await import("@/app/api/roadmap/save/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/save", {
        method: "POST",
        headers: { "x-roadmap-secret": "owner-secret" },
        body: JSON.stringify(REMOTE_SEED),
      }),
    );
    expect(res.status).toBe(503);
  });

  it("POST returns 400 on invalid JSON body", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "owner-secret");
    vi.stubEnv("ROADMAP_GIST_ID", "gist-1");
    vi.stubEnv("GITHUB_TOKEN", "ghp_123");

    const { POST } = await import("@/app/api/roadmap/save/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/save", {
        method: "POST",
        headers: { "x-roadmap-secret": "owner-secret" },
        body: "{not-json",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("POST returns 400 when payload fails RoadmapSeedSchema", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "owner-secret");
    vi.stubEnv("ROADMAP_GIST_ID", "gist-1");
    vi.stubEnv("GITHUB_TOKEN", "ghp_123");

    const { POST } = await import("@/app/api/roadmap/save/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/save", {
        method: "POST",
        headers: { "x-roadmap-secret": "owner-secret" },
        body: JSON.stringify({ updatedAt: "now", roadmaps: [{ id: "" }] }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("POST PATCHes GitHub Gist and revalidates roadmap cache tag on valid save", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "owner-secret");
    vi.stubEnv("ROADMAP_GIST_ID", "gist-1");
    vi.stubEnv("GITHUB_TOKEN", "ghp_123");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    const { POST } = await import("@/app/api/roadmap/save/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/save", {
        method: "POST",
        headers: { "x-roadmap-secret": "owner-secret" },
        body: JSON.stringify(REMOTE_SEED),
      }),
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as { saved: boolean; updatedAt: string };
    expect(json.saved).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.github.com/gists/gist-1",
      expect.objectContaining({ method: "PATCH" }),
    );
    expect(revalidateTagMock).toHaveBeenCalledWith("roadmap", "max");
  });

  it("POST returns 502 if GitHub Gist PATCH fails", async () => {
    vi.stubEnv("ROADMAP_REVALIDATE_SECRET", "owner-secret");
    vi.stubEnv("ROADMAP_GIST_ID", "gist-1");
    vi.stubEnv("GITHUB_TOKEN", "ghp_123");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Unauthorized", { status: 401 }),
    );

    const { POST } = await import("@/app/api/roadmap/save/route");
    const res = await POST(
      new Request("http://localhost/api/roadmap/save", {
        method: "POST",
        headers: { "x-roadmap-secret": "owner-secret" },
        body: JSON.stringify(REMOTE_SEED),
      }),
    );
    expect(res.status).toBe(502);
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });
});

describe("GET /api/roadmap/card (next/og PNG rendering)", () => {
  it("renders a valid PNG buffer for a top-level milestone with children", async () => {
    delete process.env.ROADMAP_GIST_ID;
    delete process.env.ROADMAP_GITHUB_URL;
    const { NextRequest } = await import("next/server");
    const { GET } = await import("@/app/api/roadmap/card/route");

    const res = await GET(
      new NextRequest(
        "http://localhost/api/roadmap/card?track=network-engineer&id=introduction",
      ),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/png");
    const buf = await res.arrayBuffer();
    expect(buf.byteLength).toBeGreaterThan(1000);
  });

  it("renders a valid PNG buffer for a nested skill with markdown (dark theme)", async () => {
    delete process.env.ROADMAP_GIST_ID;
    delete process.env.ROADMAP_GITHUB_URL;
    const { NextRequest } = await import("next/server");
    const { GET } = await import("@/app/api/roadmap/card/route");

    const res = await GET(
      new NextRequest(
        "http://localhost/api/roadmap/card?track=network-engineer&id=ospf&theme=dark",
      ),
    );
    expect(res.status).toBe(200);
    const buf = await res.arrayBuffer();
    expect(buf.byteLength).toBeGreaterThan(1000);
  });

  it("renders a valid PNG buffer in light theme", async () => {
    delete process.env.ROADMAP_GIST_ID;
    delete process.env.ROADMAP_GITHUB_URL;
    const { NextRequest } = await import("next/server");
    const { GET } = await import("@/app/api/roadmap/card/route");

    const res = await GET(
      new NextRequest(
        "http://localhost/api/roadmap/card?track=network-engineer&id=introduction&theme=light",
      ),
    );
    expect(res.status).toBe(200);
    const buf = await res.arrayBuffer();
    expect(buf.byteLength).toBeGreaterThan(1000);
  });
});
