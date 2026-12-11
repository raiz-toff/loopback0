import type {
  DiagramLayout,
  RoadmapDoc,
  RoadmapItem,
  RoadmapStatus,
} from "./schema";

export interface DiagramNode {
  id: string;
  title: string;
  status: RoadmapStatus;
  kind: "root" | "milestone" | "branch";
  stepNumber?: number;
  depth: number;
  x: number;
  y: number;
  href?: string;
}

export interface DiagramEdge {
  id: string;
  fromId: string;
  toId: string;
  kind: "path" | "spoke";
  d: string;
  status: RoadmapStatus;
}

export interface DiagramGraph {
  id: string;
  title: string;
  layout: DiagramLayout;
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

const H_STEP_X = 230;
const H_LEAF_Y = 44;
const V_STEP_Y = 120;
const V_LEAF_X = 200;
const PAD = 48;

function measureHeight(item: RoadmapItem): number {
  if (!item.children?.length) return H_LEAF_Y;
  return item.children.reduce((sum, c) => sum + measureHeight(c), 0);
}

function measureWidth(item: RoadmapItem): number {
  if (!item.children?.length) return V_LEAF_X;
  return item.children.reduce((sum, c) => sum + measureWidth(c), 0);
}

function buildHorizontal(doc: RoadmapDoc): DiagramGraph {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];
  const rootItem: RoadmapItem = {
    id: `${doc.id}-root`,
    title: doc.title,
    status: "in-progress",
    children: doc.items,
  };

  const totalH = Math.max(240, measureHeight(rootItem));
  let maxX = 240;

  const walk = (
    item: RoadmapItem,
    depth: number,
    x: number,
    yStart: number,
    kind: DiagramNode["kind"],
    stepNumber?: number,
  ): DiagramNode => {
    const h = measureHeight(item);
    const y = Math.round(yStart + h / 2);
    if (x > maxX) maxX = x;

    const node: DiagramNode = {
      id: item.id,
      title: item.title,
      status: item.status,
      kind,
      stepNumber,
      depth,
      x,
      y,
      href: item.href,
    };
    nodes.push(node);

    let cursorY = yStart;
    (item.children ?? []).forEach((child, idx) => {
      const ch = measureHeight(child);
      const childNode = walk(
        child,
        depth + 1,
        x + H_STEP_X,
        cursorY,
        depth === 0 ? "milestone" : "branch",
        depth === 0 ? idx + 1 : undefined,
      );
      const midX = Math.round((node.x + childNode.x) / 2);
      edges.push({
        id: `${node.id}->${childNode.id}`,
        fromId: node.id,
        toId: childNode.id,
        kind: "spoke",
        d: `M ${node.x} ${node.y} C ${midX} ${node.y}, ${midX} ${childNode.y}, ${childNode.x} ${childNode.y}`,
        status: child.status,
      });
      cursorY += ch;
    });

    return node;
  };

  walk(rootItem, 0, PAD + 90, PAD, "root");

  return {
    id: doc.id,
    title: doc.title,
    layout: "horizontal",
    width: maxX + PAD + 140,
    height: totalH + PAD * 2,
    nodes,
    edges,
  };
}

function buildVertical(doc: RoadmapDoc): DiagramGraph {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];
  const rootItem: RoadmapItem = {
    id: `${doc.id}-root`,
    title: doc.title,
    status: "in-progress",
    children: doc.items,
  };

  const totalW = Math.max(640, measureWidth(rootItem));
  let maxY = 180;

  const walk = (
    item: RoadmapItem,
    depth: number,
    xStart: number,
    y: number,
    kind: DiagramNode["kind"],
    stepNumber?: number,
  ): DiagramNode => {
    const w = measureWidth(item);
    const x = Math.round(xStart + w / 2);
    if (y > maxY) maxY = y;

    const node: DiagramNode = {
      id: item.id,
      title: item.title,
      status: item.status,
      kind,
      stepNumber,
      depth,
      x,
      y,
      href: item.href,
    };
    nodes.push(node);

    let cursorX = xStart;
    (item.children ?? []).forEach((child, idx) => {
      const cw = measureWidth(child);
      const childNode = walk(
        child,
        depth + 1,
        cursorX,
        y + V_STEP_Y,
        depth === 0 ? "milestone" : "branch",
        depth === 0 ? idx + 1 : undefined,
      );
      const midY = Math.round((node.y + childNode.y) / 2);
      edges.push({
        id: `${node.id}->${childNode.id}`,
        fromId: node.id,
        toId: childNode.id,
        kind: "spoke",
        d: `M ${node.x} ${node.y} C ${node.x} ${midY}, ${childNode.x} ${midY}, ${childNode.x} ${childNode.y}`,
        status: child.status,
      });
      cursorX += cw;
    });

    return node;
  };

  walk(rootItem, 0, PAD, PAD + 20, "root");

  return {
    id: doc.id,
    title: doc.title,
    layout: "vertical",
    width: totalW + PAD * 2,
    height: maxY + PAD + 60,
    nodes,
    edges,
  };
}

function buildFishbone(doc: RoadmapDoc): DiagramGraph {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];
  const spineY = 250;
  const startX = 120;
  const gapX = 240;

  const rootNode: DiagramNode = {
    id: `${doc.id}-root`,
    title: doc.title,
    status: "in-progress",
    kind: "root",
    depth: 0,
    x: startX,
    y: spineY,
  };
  nodes.push(rootNode);

  let prevX = startX;
  doc.items.forEach((item, idx) => {
    const dir = idx % 2 === 0 ? -1 : 1; // alternate above and below spine
    const joinX = startX + 190 + idx * gapX;
    const boneX = joinX + 55;
    const boneY = spineY + dir * 165;

    edges.push({
      id: `spine-${idx}`,
      fromId: rootNode.id,
      toId: item.id,
      kind: "path",
      d: `M ${prevX} ${spineY} L ${joinX} ${spineY}`,
      status: item.status,
    });
    prevX = joinX;

    const mNode: DiagramNode = {
      id: item.id,
      title: item.title,
      status: item.status,
      kind: "milestone",
      stepNumber: idx + 1,
      depth: 1,
      x: boneX,
      y: boneY,
      href: item.href,
    };
    nodes.push(mNode);

    edges.push({
      id: `rib-${item.id}`,
      fromId: rootNode.id,
      toId: item.id,
      kind: "spoke",
      d: `M ${joinX} ${spineY} L ${boneX} ${boneY}`,
      status: item.status,
    });

    const leaves = item.children ?? [];
    leaves.forEach((child, cIdx) => {
      const t = (cIdx + 1) / (leaves.length + 1);
      const lx = Math.round(joinX + (boneX - joinX) * t);
      const ly = Math.round(spineY + (boneY - spineY) * t);
      const leafX = lx + 95;

      const cNode: DiagramNode = {
        id: child.id,
        title: child.title,
        status: child.status,
        kind: "branch",
        depth: 2,
        x: leafX,
        y: ly,
        href: child.href,
      };
      nodes.push(cNode);

      edges.push({
        id: `leaf-${child.id}`,
        fromId: item.id,
        toId: child.id,
        kind: "spoke",
        d: `M ${lx} ${ly} L ${leafX} ${ly}`,
        status: child.status,
      });
    });
  });

  return {
    id: doc.id,
    title: doc.title,
    layout: "fishbone",
    width: Math.max(760, prevX + 260),
    height: spineY * 2,
    nodes,
    edges,
  };
}

function buildWinding(doc: RoadmapDoc): DiagramGraph {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];
  const stepX = 240;
  const baseY = 210;
  const wave = 72;
  const padX = 150;

  let prev: DiagramNode | null = null;

  doc.items.forEach((item, idx) => {
    const x = padX + idx * stepX;
    const isEven = idx % 2 === 0;
    const y = baseY + (isEven ? wave : -wave);

    const m: DiagramNode = {
      id: item.id,
      title: item.title,
      status: item.status,
      kind: "milestone",
      stepNumber: idx + 1,
      depth: 0,
      x,
      y,
      href: item.href,
    };
    nodes.push(m);

    if (prev) {
      const midX = Math.round((prev.x + x) / 2);
      edges.push({
        id: `${prev.id}->${m.id}`,
        fromId: prev.id,
        toId: m.id,
        kind: "path",
        d: `M ${prev.x} ${prev.y} C ${midX} ${prev.y}, ${midX} ${y}, ${x} ${y}`,
        status: item.status,
      });
    }

    const kids = item.children ?? [];
    const baseAngle = isEven ? Math.PI / 2 : -Math.PI / 2;
    const spread = Math.min(Math.PI * 0.85, Math.max(0.55, kids.length * 0.42));
    const start = baseAngle - spread / 2;
    const step = kids.length > 1 ? spread / (kids.length - 1) : 0;

    kids.forEach((child, cIdx) => {
      const angle = kids.length === 1 ? baseAngle : start + cIdx * step;
      const cx = Math.round(m.x + 125 * Math.cos(angle));
      const cy = Math.round(m.y + 125 * Math.sin(angle));

      nodes.push({
        id: child.id,
        title: child.title,
        status: child.status,
        kind: "branch",
        depth: 1,
        x: cx,
        y: cy,
        href: child.href,
      });

      const mx = Math.round((m.x + cx) / 2);
      edges.push({
        id: `${m.id}->${child.id}`,
        fromId: m.id,
        toId: child.id,
        kind: "spoke",
        d: `M ${m.x} ${m.y} Q ${mx} ${m.y}, ${cx} ${cy}`,
        status: child.status,
      });
    });

    prev = m;
  });

  return {
    id: doc.id,
    title: doc.title,
    layout: "winding",
    width: Math.max(720, padX * 2 + Math.max(0, doc.items.length - 1) * stepX),
    height: baseY * 2 + 40,
    nodes,
    edges,
  };
}

/**
 * Compiles a RoadmapDoc into any supported layout:
 * horizontal mindmap, vertical tree, fishbone, or winding journey.
 */
export function buildDiagramFromSeed(
  doc: RoadmapDoc,
  layoutOverride?: DiagramLayout,
): DiagramGraph {
  const layout = layoutOverride ?? doc.layout ?? "horizontal";
  switch (layout) {
    case "vertical":
      return buildVertical(doc);
    case "fishbone":
      return buildFishbone(doc);
    case "winding":
      return buildWinding(doc);
    default:
      return buildHorizontal(doc);
  }
}
