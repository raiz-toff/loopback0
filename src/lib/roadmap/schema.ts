import { z } from "zod";

export const RoadmapStatusSchema = z.enum([
  "queued",
  "in-progress",
  "completed",
]);

export type RoadmapStatus = z.infer<typeof RoadmapStatusSchema>;

export type BranchAxis = "x" | "y";
export type WingSide = "left" | "right";
export type NodeKind = "card" | "group" | "stack";
export type ResourceType = "lab" | "blog" | "badge" | "doc" | "video";

export interface RoadmapResource {
  title: string;
  href: string;
  type?: ResourceType;
  /** Optional thumbnail image URL (local `/img/...` or remote). */
  image?: string;
  /** Optional short summary shown in the sidebar resource card. */
  description?: string;
}

export const RoadmapResourceSchema = z.object({
  title: z.string().min(1),
  href: z.string().min(1),
  type: z.enum(["lab", "blog", "badge", "doc", "video"]).optional(),
  image: z.string().optional(),
  description: z.string().optional(),
});

export interface RoadmapItem {
  id: string;
  title: string;
  status: RoadmapStatus;
  /** Optional phase heading rendered on the center spine above this core topic. */
  phase?: string;
  /** Optional column group (`1` or `2`) for the adaptive two-column desktop layout. */
  column?: 1 | 2;
  /** Optional visual arrangement for branch nodes (`card` | `group` | `stack`). */
  kind?: NodeKind;
  /** Optional wing side off a center topic (`left` | `right`). */
  side?: WingSide;
  /** Optional grid column count for `kind: "group"` skill clusters. */
  columns?: 1 | 2 | 3;
  date?: string;
  description?: string;
  /** Optional small Markdown block rendered inside the sidebar drawer. */
  markdown?: string;
  /** Direction this node's children grow (`"x"` horizontal or `"y"` vertical). Defaults to alternating. */
  direction?: BranchAxis;
  href?: string;
  /** Optional thumbnail image URL for this node's primary link. */
  image?: string;
  /** Optional attached labs, blog posts, badges, or reference links shown in the sidebar drawer. */
  resources?: RoadmapResource[];
  children?: RoadmapItem[];
}

export const RoadmapItemSchema: z.ZodType<RoadmapItem> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    status: RoadmapStatusSchema.default("queued"),
    phase: z.string().optional(),
    column: z.union([z.literal(1), z.literal(2)]).optional(),
    kind: z.enum(["card", "group", "stack"]).optional(),
    side: z.enum(["left", "right"]).optional(),
    columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    date: z.string().optional(),
    description: z.string().optional(),
    markdown: z.string().optional(),
    direction: z.enum(["x", "y"]).optional(),
    href: z.string().optional(),
    image: z.string().optional(),
    resources: z.array(RoadmapResourceSchema).optional(),
    children: z.array(RoadmapItemSchema).optional(),
  }),
);

export const DiagramLayoutSchema = z.enum([
  "horizontal",
  "vertical",
  "fishbone",
  "winding",
]);

export type DiagramLayout = z.infer<typeof DiagramLayoutSchema>;

export const RoadmapDocSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  layout: DiagramLayoutSchema.default("horizontal"),
  updatedAt: z.string(),
  items: z.array(RoadmapItemSchema),
});

export type RoadmapDoc = z.infer<typeof RoadmapDocSchema>;

export const RoadmapSeedSchema = z.object({
  updatedAt: z.string(),
  roadmaps: z.array(RoadmapDocSchema),
});

export type RoadmapSeed = z.infer<typeof RoadmapSeedSchema>;
