import { describe, expect, it } from "vitest";
import {
  DiagramLayoutSchema,
  RoadmapDocSchema,
  RoadmapItemSchema,
  RoadmapSeedSchema,
  RoadmapStatusSchema,
  type RoadmapItem,
} from "./schema";
import { SEED_ROADMAPS } from "./seed";

function collectAllItems(items: RoadmapItem[]): RoadmapItem[] {
  const out: RoadmapItem[] = [];
  for (const item of items) {
    out.push(item);
    if (item.children?.length) {
      out.push(...collectAllItems(item.children));
    }
  }
  return out;
}

describe("RoadmapStatusSchema", () => {
  it("accepts queued", () => {
    expect(RoadmapStatusSchema.parse("queued")).toBe("queued");
  });

  it("accepts in-progress", () => {
    expect(RoadmapStatusSchema.parse("in-progress")).toBe("in-progress");
  });

  it("accepts completed", () => {
    expect(RoadmapStatusSchema.parse("completed")).toBe("completed");
  });

  it("rejects unknown status strings", () => {
    expect(() => RoadmapStatusSchema.parse("done")).toThrow();
  });

  it("rejects empty status strings", () => {
    expect(() => RoadmapStatusSchema.parse("")).toThrow();
  });
});

describe("DiagramLayoutSchema", () => {
  it("accepts horizontal, vertical, fishbone, and winding", () => {
    expect(DiagramLayoutSchema.parse("horizontal")).toBe("horizontal");
    expect(DiagramLayoutSchema.parse("vertical")).toBe("vertical");
    expect(DiagramLayoutSchema.parse("fishbone")).toBe("fishbone");
    expect(DiagramLayoutSchema.parse("winding")).toBe("winding");
  });

  it("rejects unsupported layout names", () => {
    expect(() => DiagramLayoutSchema.parse("radial")).toThrow();
  });
});

describe("RoadmapItemSchema", () => {
  it("parses a minimal valid item and defaults status to queued", () => {
    const parsed = RoadmapItemSchema.parse({ id: "bgp", title: "BGP" });
    expect(parsed.status).toBe("queued");
  });

  it("rejects empty id", () => {
    expect(() =>
      RoadmapItemSchema.parse({ id: "", title: "Valid Title" }),
    ).toThrow();
  });

  it("rejects empty title", () => {
    expect(() =>
      RoadmapItemSchema.parse({ id: "valid-id", title: "" }),
    ).toThrow();
  });

  it("accepts phase, kind, side, columns, column, direction, markdown, and href", () => {
    const parsed = RoadmapItemSchema.parse({
      id: "routing",
      title: "Routing",
      status: "in-progress",
      phase: "Building a Network",
      kind: "group",
      side: "left",
      columns: 3,
      column: 2,
      direction: "x",
      markdown: "Using **OSPF** with `Area 0`",
      href: "/docs/ccna-labs/3.0-ip-connect/ospf",
    });
    expect(parsed.columns).toBe(3);
    expect(parsed.column).toBe(2);
    expect(parsed.side).toBe("left");
    expect(parsed.direction).toBe("x");
  });

  it("rejects invalid kind values", () => {
    expect(() =>
      RoadmapItemSchema.parse({ id: "x", title: "X", kind: "table" }),
    ).toThrow();
  });

  it("rejects invalid side values", () => {
    expect(() =>
      RoadmapItemSchema.parse({ id: "x", title: "X", side: "center" }),
    ).toThrow();
  });

  it("rejects invalid group columns (0 or 4)", () => {
    expect(() =>
      RoadmapItemSchema.parse({ id: "x", title: "X", columns: 0 }),
    ).toThrow();
    expect(() =>
      RoadmapItemSchema.parse({ id: "x", title: "X", columns: 4 }),
    ).toThrow();
  });

  it("rejects invalid adaptive column (0 or 3)", () => {
    expect(() =>
      RoadmapItemSchema.parse({ id: "x", title: "X", column: 0 }),
    ).toThrow();
    expect(() =>
      RoadmapItemSchema.parse({ id: "x", title: "X", column: 3 }),
    ).toThrow();
  });

  it("rejects invalid branch direction", () => {
    expect(() =>
      RoadmapItemSchema.parse({ id: "x", title: "X", direction: "z" }),
    ).toThrow();
  });

  it("supports deeply nested recursive children (5 levels deep)", () => {
    const deep = RoadmapItemSchema.parse({
      id: "l1",
      title: "L1",
      direction: "x",
      children: [
        {
          id: "l2",
          title: "L2",
          direction: "y",
          children: [
            {
              id: "l3",
              title: "L3",
              direction: "x",
              children: [
                {
                  id: "l4",
                  title: "L4",
                  direction: "y",
                  children: [
                    { id: "l5", title: "L5", status: "completed" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(deep.children?.[0].children?.[0].children?.[0].children?.[0].id).toBe(
      "l5",
    );
  });

  it("rejects invalid nested child inside a valid parent", () => {
    expect(() =>
      RoadmapItemSchema.parse({
        id: "parent",
        title: "Parent",
        children: [{ id: "", title: "Broken child" }],
      }),
    ).toThrow();
  });
});

describe("RoadmapDocSchema & RoadmapSeedSchema", () => {
  it("parses a minimal valid doc and defaults layout to horizontal", () => {
    const doc = RoadmapDocSchema.parse({
      id: "net",
      title: "Networking",
      updatedAt: "2026-12-10T00:00:00Z",
      items: [],
    });
    expect(doc.layout).toBe("horizontal");
  });

  it("rejects doc missing updatedAt", () => {
    expect(() =>
      RoadmapDocSchema.parse({ id: "net", title: "Networking", items: [] }),
    ).toThrow();
  });

  it("rejects seed with non-array roadmaps", () => {
    expect(() =>
      RoadmapSeedSchema.parse({ updatedAt: "2026-12-10T00:00:00Z", roadmaps: {} }),
    ).toThrow();
  });
});

describe("SEED_ROADMAPS integrity", () => {
  it("passes strict RoadmapSeedSchema validation", () => {
    expect(() => RoadmapSeedSchema.parse(SEED_ROADMAPS)).not.toThrow();
  });

  it("contains at least one roadmap track", () => {
    expect(SEED_ROADMAPS.roadmaps.length).toBeGreaterThan(0);
  });

  it("has primary track id network-engineer", () => {
    expect(SEED_ROADMAPS.roadmaps[0].id).toBe("network-engineer");
  });

  it("has non-empty title and description on primary track", () => {
    const primary = SEED_ROADMAPS.roadmaps[0];
    expect(primary.title.trim().length).toBeGreaterThan(0);
    expect(primary.description?.trim().length).toBeGreaterThan(0);
  });

  it("has globally unique item IDs across all nesting levels", () => {
    const all = collectAllItems(SEED_ROADMAPS.roadmaps[0].items);
    const ids = all.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every item has a non-empty trimmed title", () => {
    const all = collectAllItems(SEED_ROADMAPS.roadmaps[0].items);
    for (const item of all) {
      expect(item.title.trim().length).toBeGreaterThan(0);
    }
  });

  it("every href starts with /docs/, /blog/, or https://", () => {
    const all = collectAllItems(SEED_ROADMAPS.roadmaps[0].items);
    const withHref = all.filter((i) => Boolean(i.href));
    expect(withHref.length).toBeGreaterThan(0);
    for (const item of withHref) {
      expect(
        item.href!.startsWith("/docs/") ||
          item.href!.startsWith("/blog/") ||
          item.href!.startsWith("https://"),
      ).toBe(true);
    }
  });

  it("starts with Certifications phase", () => {
    expect(SEED_ROADMAPS.roadmaps[0].items[0].phase).toBe("Certifications");
  });

  it("includes Homelab & Infrastructure phase", () => {
    const homelabStart = SEED_ROADMAPS.roadmaps[0].items.find(
      (i) => i.id === "homelab-stack",
    );
    expect(homelabStart?.id).toBe("homelab-stack");
    expect(homelabStart?.phase).toBe("Homelab & Infrastructure");
  });

  it("contains all three learning statuses (completed, in-progress, queued)", () => {
    const all = collectAllItems(SEED_ROADMAPS.roadmaps[0].items);
    const statuses = new Set(all.map((i) => i.status));
    expect(statuses.has("completed")).toBe(true);
    expect(statuses.has("in-progress")).toBe(true);
    expect(statuses.has("queued")).toBe(true);
  });

  it("contains sample inline markdown blocks on cards", () => {
    const all = collectAllItems(SEED_ROADMAPS.roadmaps[0].items);
    const withMd = all.filter((i) => Boolean(i.markdown?.trim()));
    expect(withMd.length).toBeGreaterThanOrEqual(4);
  });

  it("every group/stack node has at least one child skill", () => {
    const all = collectAllItems(SEED_ROADMAPS.roadmaps[0].items);
    const containers = all.filter(
      (i) => i.kind === "group" || i.kind === "stack",
    );
    expect(containers.length).toBeGreaterThan(0);
    for (const c of containers) {
      expect(c.children?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it("has valid ISO timestamp on updatedAt", () => {
    expect(Number.isNaN(Date.parse(SEED_ROADMAPS.updatedAt))).toBe(false);
  });
});
