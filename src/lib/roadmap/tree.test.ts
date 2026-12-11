import { describe, expect, it } from "vitest";
import type { RoadmapItem } from "./schema";
import { SEED_ROADMAPS } from "./seed";
import {
  buildPhaseMap,
  collectActiveSkills,
  collectLeafTitles,
  countSkills,
  deriveEffectiveStatus,
  findMilestone,
  matchesStatus,
  resolveAdaptiveMode,
  splitColumns,
  stripMarkdown,
  toggleBranchAccordion,
  togglePhaseAccordion,
} from "./tree";

const SAMPLE_ITEMS: RoadmapItem[] = [
  {
    id: "t1",
    phase: "Phase A",
    title: "Topic 1",
    status: "completed",
    children: [
      {
        id: "g1",
        title: "Group 1",
        kind: "group",
        side: "left",
        status: "completed",
        children: [
          { id: "s1", title: "Skill 1", status: "completed" },
          { id: "s2", title: "Skill 2", status: "in-progress" },
        ],
      },
      {
        id: "st1",
        title: "Stack 1",
        kind: "stack",
        side: "right",
        status: "queued",
        children: [{ id: "s3", title: "Skill 3", status: "queued" }],
      },
    ],
  },
  {
    id: "t2",
    title: "Topic 2",
    status: "in-progress",
    children: [
      {
        id: "c1",
        title: "Card 1",
        kind: "card",
        status: "in-progress",
        children: [
          { id: "c1-sub", title: "Sub Card", status: "completed" },
        ],
      },
    ],
  },
  {
    id: "t3",
    phase: "Phase B",
    column: 2,
    title: "Topic 3",
    status: "queued",
    children: [
      { id: "s4", title: "Skill 4", status: "in-progress" },
      { id: "s5", title: "Skill 5", status: "queued" },
    ],
  },
  {
    id: "t4",
    title: "Topic 4",
    status: "completed",
  },
];

describe("countSkills", () => {
  it("returns zeros for undefined", () => {
    expect(countSkills(undefined)).toEqual({
      total: 0,
      done: 0,
      inProgress: 0,
    });
  });

  it("returns zeros for empty array", () => {
    expect(countSkills([])).toEqual({ total: 0, done: 0, inProgress: 0 });
  });

  it("counts a single completed item", () => {
    expect(
      countSkills([{ id: "a", title: "A", status: "completed" }]),
    ).toEqual({ total: 1, done: 1, inProgress: 0 });
  });

  it("counts a single in-progress item", () => {
    expect(
      countSkills([{ id: "a", title: "A", status: "in-progress" }]),
    ).toEqual({ total: 1, done: 0, inProgress: 1 });
  });

  it("counts a single queued item", () => {
    expect(countSkills([{ id: "a", title: "A", status: "queued" }])).toEqual({
      total: 1,
      done: 0,
      inProgress: 0,
    });
  });

  it("does not double-count group containers when they have children", () => {
    const res = countSkills([
      {
        id: "grp",
        title: "Grp",
        kind: "group",
        status: "completed",
        children: [
          { id: "a", title: "A", status: "completed" },
          { id: "b", title: "B", status: "queued" },
        ],
      },
    ]);
    expect(res).toEqual({ total: 2, done: 1, inProgress: 0 });
  });

  it("does not double-count stack containers when they have children", () => {
    const res = countSkills([
      {
        id: "stk",
        title: "Stk",
        kind: "stack",
        status: "in-progress",
        children: [
          { id: "a", title: "A", status: "in-progress" },
          { id: "b", title: "B", status: "in-progress" },
        ],
      },
    ]);
    expect(res).toEqual({ total: 2, done: 0, inProgress: 2 });
  });

  it("counts empty group container as 1 item", () => {
    const res = countSkills([
      { id: "empty-g", title: "Empty", kind: "group", status: "queued" },
    ]);
    expect(res).toEqual({ total: 1, done: 0, inProgress: 0 });
  });

  it("counts nested card children recursively", () => {
    const res = countSkills(SAMPLE_ITEMS);
    // t1(done) + s1(done) + s2(ip) + s3(q) + t2(ip) + c1(ip) + c1-sub(done) + t3(q) + s4(ip) + s5(q) + t4(done) = 11
    expect(res).toEqual({ total: 11, done: 4, inProgress: 4 });
  });

  it("never reports done + inProgress > total on SEED_ROADMAPS", () => {
    const res = countSkills(SEED_ROADMAPS.roadmaps[0].items);
    expect(res.total).toBeGreaterThan(20);
    expect(res.done + res.inProgress).toBeLessThanOrEqual(res.total);
  });
});

describe("deriveEffectiveStatus", () => {
  it("returns item.status directly for leaf nodes", () => {
    expect(
      deriveEffectiveStatus({ id: "a", title: "A", status: "completed" }),
    ).toBe("completed");
    expect(
      deriveEffectiveStatus({ id: "b", title: "B", status: "queued" }),
    ).toBe("queued");
  });

  it("returns completed only when all nested skills are completed", () => {
    expect(
      deriveEffectiveStatus({
        id: "p",
        title: "P",
        status: "queued",
        children: [
          { id: "c1", title: "C1", status: "completed" },
          { id: "c2", title: "C2", status: "completed" },
        ],
      }),
    ).toBe("completed");
  });

  it("returns in-progress when parent is marked completed but a child is still in-progress or queued", () => {
    expect(deriveEffectiveStatus(SAMPLE_ITEMS[0])).toBe("in-progress");
  });

  it("returns queued when all nested skills are queued", () => {
    expect(
      deriveEffectiveStatus({
        id: "p",
        title: "P",
        status: "completed",
        children: [
          { id: "c1", title: "C1", status: "queued" },
          { id: "c2", title: "C2", status: "queued" },
        ],
      }),
    ).toBe("queued");
  });
});

describe("matchesStatus", () => {
  it("matches direct status on a leaf node", () => {
    expect(
      matchesStatus({ id: "a", title: "A", status: "completed" }, "completed"),
    ).toBe(true);
  });

  it("returns false when neither item nor children match", () => {
    expect(
      matchesStatus({ id: "a", title: "A", status: "completed" }, "queued"),
    ).toBe(false);
  });

  it("matches deeply nested descendant status", () => {
    expect(matchesStatus(SAMPLE_ITEMS[0], "queued")).toBe(true);
    expect(matchesStatus(SAMPLE_ITEMS[0], "in-progress")).toBe(true);
  });

  it("matches completed child under in-progress parent", () => {
    expect(matchesStatus(SAMPLE_ITEMS[1], "completed")).toBe(true);
  });

  it("returns false for queued on a tree with only completed/in-progress", () => {
    expect(matchesStatus(SAMPLE_ITEMS[1], "queued")).toBe(false);
  });
});

describe("buildPhaseMap", () => {
  it("returns empty object for empty items", () => {
    expect(buildPhaseMap([])).toEqual({});
  });

  it("defaults to General when first item has no phase", () => {
    const map = buildPhaseMap([
      { id: "a", title: "A", status: "queued" },
      { id: "b", title: "B", status: "queued" },
    ]);
    expect(map).toEqual({ a: "General", b: "General" });
  });

  it("inherits phase across subsequent items until next explicit phase", () => {
    expect(buildPhaseMap(SAMPLE_ITEMS)).toEqual({
      t1: "Phase A",
      t2: "Phase A",
      t3: "Phase B",
      t4: "Phase B",
    });
  });

  it("maps all 4 phases on SEED_ROADMAPS accurately", () => {
    const map = buildPhaseMap(SEED_ROADMAPS.roadmaps[0].items);
    expect(map["cert-foundations"]).toBe("Certifications");
    expect(map["cert-associate"]).toBe("Certifications");
    expect(map["switching-vlans"]).toBe("Core Networking & Labs");
    expect(map["homelab-stack"]).toBe("Homelab & Infrastructure");
    expect(map["scripting-netdevops"]).toBe("Automation & Tooling");
  });
});

describe("splitColumns", () => {
  it("returns empty columns for empty list", () => {
    expect(splitColumns([])).toEqual({ col1: [], col2: [] });
  });

  it("places all items in col1 when no column property is set", () => {
    const items: RoadmapItem[] = [
      { id: "a", title: "A", status: "queued" },
      { id: "b", title: "B", status: "queued" },
    ];
    const { col1, col2 } = splitColumns(items);
    expect(col1.map((i) => i.id)).toEqual(["a", "b"]);
    expect(col2).toEqual([]);
  });

  it("splits and inherits column: 2 for subsequent items", () => {
    const { col1, col2 } = splitColumns(SAMPLE_ITEMS);
    expect(col1.map((i) => i.id)).toEqual(["t1", "t2"]);
    expect(col2.map((i) => i.id)).toEqual(["t3", "t4"]);
  });

  it("allows explicitly switching back to column: 1", () => {
    const items: RoadmapItem[] = [
      { id: "a", title: "A", status: "queued", column: 2 },
      { id: "b", title: "B", status: "queued", column: 1 },
    ];
    const { col1, col2 } = splitColumns(items);
    expect(col2.map((i) => i.id)).toEqual(["a"]);
    expect(col1.map((i) => i.id)).toEqual(["b"]);
  });

  it("places SEED_ROADMAPS items in single-column col1 by default", () => {
    const { col1, col2 } = splitColumns(SEED_ROADMAPS.roadmaps[0].items);
    expect(col1.length).toBe(SEED_ROADMAPS.roadmaps[0].items.length);
    expect(col2.length).toBe(0);
    expect(col1[0].id).toBe("cert-foundations");
  });
});

describe("resolveAdaptiveMode", () => {
  const { col1, col2 } = splitColumns(SAMPLE_ITEMS);

  it("returns single-column when col2 is empty", () => {
    expect(resolveAdaptiveMode(col1, [], { t1: true })).toBe("single-column");
  });

  it("returns single-column when col1 is empty", () => {
    expect(resolveAdaptiveMode([], col2, { t3: true })).toBe("single-column");
  });

  it("returns col1-wide when only col1 has an open item", () => {
    expect(resolveAdaptiveMode(col1, col2, { t1: true })).toBe("col1-wide");
  });

  it("returns col2-wide when only col2 has an open item", () => {
    expect(resolveAdaptiveMode(col1, col2, { t3: true })).toBe("col2-wide");
  });

  it("returns both-collapsed when neither column has an open item", () => {
    expect(resolveAdaptiveMode(col1, col2, {})).toBe("both-collapsed");
  });

  it("returns both-open when both columns have open items", () => {
    expect(resolveAdaptiveMode(col1, col2, { t1: true, t3: true })).toBe(
      "both-open",
    );
  });
});

describe("toggleBranchAccordion", () => {
  const phaseById = buildPhaseMap(SAMPLE_ITEMS);

  it("opens a closed topic and closes topics in other phases", () => {
    const next = toggleBranchAccordion(
      SAMPLE_ITEMS,
      phaseById,
      { t1: true, t2: true },
      "t3",
    );
    expect(next).toEqual({ t3: true, t4: false });
  });

  it("preserves open siblings in the same phase when opening a second topic", () => {
    const next = toggleBranchAccordion(
      SAMPLE_ITEMS,
      phaseById,
      { t1: true },
      "t2",
    );
    expect(next).toEqual({ t1: true, t2: true });
  });

  it("closes an already-open topic without closing its same-phase sibling", () => {
    const next = toggleBranchAccordion(
      SAMPLE_ITEMS,
      phaseById,
      { t1: true, t2: true },
      "t1",
    );
    expect(next).toEqual({ t1: false, t2: true });
  });

  it("handles toggling from completely empty openMap", () => {
    const next = toggleBranchAccordion(SAMPLE_ITEMS, phaseById, {}, "t4");
    expect(next).toEqual({ t3: false, t4: true });
  });
});

describe("togglePhaseAccordion", () => {
  const phaseById = buildPhaseMap(SAMPLE_ITEMS);

  it("opens all topics in target phase and closes other phases", () => {
    const next = togglePhaseAccordion(
      SAMPLE_ITEMS,
      phaseById,
      { t1: true, t2: true },
      "Phase B",
    );
    expect(next).toEqual({ t3: true, t4: true });
  });

  it("collapses all topics in target phase when any topic in it is already open", () => {
    const next = togglePhaseAccordion(
      SAMPLE_ITEMS,
      phaseById,
      { t1: true, t2: false },
      "Phase A",
    );
    expect(next).toEqual({ t1: false, t2: false });
  });

  it("returns unchanged open states if target phase does not exist", () => {
    const next = togglePhaseAccordion(
      SAMPLE_ITEMS,
      phaseById,
      { t1: true },
      "Nonexistent",
    );
    expect(next).toEqual({});
  });
});

describe("findMilestone", () => {
  it("finds a top-level topic with its phase, topId, and topIndex", () => {
    const match = findMilestone(SAMPLE_ITEMS, "t3");
    expect(match).not.toBeNull();
    expect(match?.item.title).toBe("Topic 3");
    expect(match?.phase).toBe("Phase B");
    expect(match?.topId).toBe("t3");
    expect(match?.topIndex).toBe(2);
    expect(match?.parentTitle).toBeUndefined();
  });

  it("finds a nested skill inside a group and resolves parentTitle and topId", () => {
    const match = findMilestone(SAMPLE_ITEMS, "s2");
    expect(match?.item.title).toBe("Skill 2");
    expect(match?.phase).toBe("Phase A");
    expect(match?.parentTitle).toBe("Group 1");
    expect(match?.topId).toBe("t1");
    expect(match?.topIndex).toBe(0);
  });

  it("finds a deeply nested recursive card child", () => {
    const match = findMilestone(SAMPLE_ITEMS, "c1-sub");
    expect(match?.item.title).toBe("Sub Card");
    expect(match?.parentTitle).toBe("Card 1");
    expect(match?.topId).toBe("t2");
    expect(match?.topIndex).toBe(1);
  });

  it("returns null for unknown id", () => {
    expect(findMilestone(SAMPLE_ITEMS, "does-not-exist")).toBeNull();
  });

  it("finds nested CCNA skill inside SEED_ROADMAPS", () => {
    const match = findMilestone(SEED_ROADMAPS.roadmaps[0].items, "ccna-200-301");
    expect(match?.item.title).toBe("CCNA (200-301)");
    expect(match?.phase).toBe("Certifications");
    expect(match?.topId).toBe("cert-associate");
  });
});

describe("collectActiveSkills", () => {
  it("collects in-progress leaf skills up to limit", () => {
    const active = collectActiveSkills(SAMPLE_ITEMS, 2);
    expect(active.map((a) => a.item.id)).toEqual(["s2", "c1"]);
    expect(active[0].topId).toBe("t1");
    expect(active[1].topId).toBe("t2");
  });

  it("skips group and stack containers even if marked in-progress", () => {
    const items: RoadmapItem[] = [
      {
        id: "top",
        title: "Top",
        status: "in-progress",
        children: [
          {
            id: "grp",
            title: "Grp",
            kind: "group",
            status: "in-progress",
            children: [{ id: "leaf", title: "Leaf", status: "in-progress" }],
          },
        ],
      },
    ];
    const active = collectActiveSkills(items, 5);
    expect(active.map((a) => a.item.id)).toEqual(["leaf"]);
  });

  it("returns empty array when no nested skills are in-progress", () => {
    const items: RoadmapItem[] = [
      { id: "top", title: "Top", status: "completed" },
    ];
    expect(collectActiveSkills(items)).toEqual([]);
  });
});

describe("collectLeafTitles", () => {
  it("returns empty array for undefined or empty children", () => {
    expect(collectLeafTitles(undefined)).toEqual([]);
    expect(collectLeafTitles([])).toEqual([]);
  });

  it("unwraps group and stack children and respects limit", () => {
    const titles = collectLeafTitles(SAMPLE_ITEMS[0].children, 2);
    expect(titles).toEqual(["Skill 1", "Skill 2"]);
  });

  it("keeps direct card titles when not a group/stack", () => {
    const titles = collectLeafTitles(SAMPLE_ITEMS[1].children, 6);
    expect(titles).toEqual(["Card 1"]);
  });
});

describe("stripMarkdown", () => {
  it("returns empty string for undefined or empty input", () => {
    expect(stripMarkdown(undefined)).toBe("");
    expect(stripMarkdown("")).toBe("");
  });

  it("strips bold, inline code, links, and collapses newlines", () => {
    const input =
      "Using **MikroTik** and `802.1Q` trunks.\n\nSee [OSPF Lab](/docs/ospf).";
    expect(stripMarkdown(input)).toBe(
      "Using MikroTik and 802.1Q trunks. See OSPF Lab.",
    );
  });
});
