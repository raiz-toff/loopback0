"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Code2,
  ListTree,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { useClickSound } from "@/hooks/use-click-sound";
import {
  RoadmapSeedSchema,
  type NodeKind,
  type RoadmapItem,
  type RoadmapSeed,
  type RoadmapStatus,
  type WingSide,
} from "@/lib/roadmap/schema";
import { SEED_ROADMAPS } from "@/lib/roadmap/seed";

const SESSION_KEY = "roadmap_owner_secret";

const STATUS_CYCLE: RoadmapStatus[] = ["queued", "in-progress", "completed"];

const STATUS_LABEL: Record<RoadmapStatus, string> = {
  completed: "Done",
  "in-progress": "In Progress",
  queued: "Not Started",
};

function statusClass(status: RoadmapStatus): string {
  if (status === "completed") {
    return "border-led-green/40 bg-led-green/10 text-led-green";
  }
  if (status === "in-progress") {
    return "border-led-amber/45 bg-led-amber/10 text-led-amber";
  }
  return "border-dashed border-border bg-transparent text-muted-foreground";
}

function nextStatus(current: RoadmapStatus): RoadmapStatus {
  const idx = STATUS_CYCLE.indexOf(current);
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
}

function ChildNodeRow({
  node,
  onChange,
  onDelete,
  depth = 0,
}: {
  node: RoadmapItem;
  onChange: (updated: RoadmapItem) => void;
  onDelete: () => void;
  depth?: number;
}) {
  const [playClick] = useClickSound();
  const [expanded, setExpanded] = useState(depth === 0);
  const children = node.children ?? [];

  const updateChild = (idx: number, updated: RoadmapItem) => {
    const next = [...children];
    next[idx] = updated;
    onChange({ ...node, children: next });
  };

  const deleteChild = (idx: number) => {
    onChange({ ...node, children: children.filter((_, i) => i !== idx) });
  };

  const addChild = () => {
    playClick();
    setExpanded(true);
    onChange({
      ...node,
      children: [
        ...children,
        { id: makeId("skill"), title: "New Skill", status: "queued" },
      ],
    });
  };

  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playClick();
            onChange({ ...node, status: nextStatus(node.status) });
          }}
          title="Click to cycle status"
          className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-xs transition-transform active:scale-[0.96] ${statusClass(node.status)}`}
        >
          {STATUS_LABEL[node.status]}
        </button>

        <input
          type="text"
          value={node.title}
          onChange={(e) => onChange({ ...node, title: e.target.value })}
          placeholder="Title"
          className="min-w-[160px] flex-1 rounded-lg border border-border bg-muted/20 px-2.5 py-1 text-sm text-foreground focus:border-link focus:outline-none"
        />

        {depth === 0 && (
          <>
            <select
              aria-label="Node kind"
              value={node.kind ?? "card"}
              onChange={(e) =>
                onChange({ ...node, kind: e.target.value as NodeKind })
              }
              className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-muted-foreground"
            >
              <option value="group">Group</option>
              <option value="stack">Stack</option>
              <option value="card">Card</option>
            </select>

            <select
              aria-label="Wing side"
              value={node.side ?? "right"}
              onChange={(e) =>
                onChange({ ...node, side: e.target.value as WingSide })
              }
              className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-muted-foreground"
            >
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
          </>
        )}

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="rounded-lg border border-border px-2 py-1 font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          {expanded ? "Hide" : `Details (${children.length})`}
        </button>

        <button
          type="button"
          onClick={() => {
            playClick();
            onDelete();
          }}
          aria-label={`Delete ${node.title}`}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-red-500"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {expanded && (
        <div className="mt-2.5 space-y-2.5 border-t border-border/60 pt-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={node.href ?? ""}
              onChange={(e) =>
                onChange({
                  ...node,
                  href: e.target.value.trim() ? e.target.value : undefined,
                })
              }
              placeholder="Lab link (e.g. /docs/ccna-labs/...)"
              className="rounded-lg border border-border bg-muted/20 px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-link focus:outline-none"
            />
            {node.kind === "group" && (
              <select
                aria-label="Group columns"
                value={node.columns ?? 2}
                onChange={(e) =>
                  onChange({
                    ...node,
                    columns: Number(e.target.value) as 1 | 2 | 3,
                  })
                }
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-muted-foreground"
              >
                <option value={1}>1 column</option>
                <option value={2}>2 columns</option>
                <option value={3}>3 columns</option>
              </select>
            )}
          </div>

          <textarea
            rows={2}
            value={node.markdown ?? ""}
            onChange={(e) =>
              onChange({
                ...node,
                markdown: e.target.value ? e.target.value : undefined,
              })
            }
            placeholder="Optional Markdown note (**bold**, `code`, - bullets)"
            className="w-full rounded-lg border border-border bg-muted/20 px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-link focus:outline-none"
          />

          <div className="space-y-2 border-l border-dashed border-link/40 pl-3 dark:border-link/40">
            {children.map((child, idx) => (
              <ChildNodeRow
                key={child.id}
                node={child}
                depth={depth + 1}
                onChange={(updated) => updateChild(idx, updated)}
                onDelete={() => deleteChild(idx)}
              />
            ))}
            <button
              type="button"
              onClick={addChild}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1 font-mono text-xs text-muted-foreground hover:border-link/50 hover:text-foreground"
            >
              <Plus className="h-3 w-3" />
              Add Skill
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function RoadmapEditor({
  initialSeed,
  source,
}: {
  initialSeed: RoadmapSeed;
  source: "github" | "seed";
}) {
  const [playClick] = useClickSound();
  const [secret, setSecret] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [seed, setSeed] = useState<RoadmapSeed>(initialSeed);
  const [mode, setMode] = useState<"visual" | "json">("visual");
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(initialSeed, null, 2),
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [openTopics, setOpenTopics] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const doc = seed.roadmaps[0];

  const verifyAndUnlock = async (candidate: string) => {
    setVerifying(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/roadmap/save", {
        method: "GET",
        headers: { "x-roadmap-secret": candidate.trim() },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setAuthError(data.error ?? "Invalid secret.");
        setUnlocked(false);
        return;
      }
      setSecret(candidate.trim());
      setUnlocked(true);
      sessionStorage.setItem(SESSION_KEY, candidate.trim());
    } catch {
      setAuthError("Could not reach server.");
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (!stored) return;
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch("/api/roadmap/save", {
          method: "GET",
          headers: { "x-roadmap-secret": stored.trim() },
        });
        if (!cancelled && res.ok) {
          setSecret(stored.trim());
          setUnlocked(true);
        }
      } catch {
        // Ignore auto-unlock failure; user can enter secret manually
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const updateDoc = (updater: (d: typeof doc) => typeof doc) => {
    const updatedDoc = updater(doc);
    const nextSeed: RoadmapSeed = {
      ...seed,
      roadmaps: [updatedDoc, ...seed.roadmaps.slice(1)],
    };
    setSeed(nextSeed);
    setJsonText(JSON.stringify(nextSeed, null, 2));
    setJsonError(null);
    setSaveMessage(null);
  };

  const handleJsonChange = (value: string) => {
    setJsonText(value);
    setSaveMessage(null);
    try {
      const parsed = RoadmapSeedSchema.safeParse(JSON.parse(value));
      if (!parsed.success) {
        setJsonError(parsed.error.issues[0]?.message ?? "Invalid schema.");
      } else {
        setSeed(parsed.data);
        setJsonError(null);
      }
    } catch {
      setJsonError("Invalid JSON syntax.");
    }
  };

  const handleSave = async () => {
    if (jsonError) return;
    playClick();
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const res = await fetch("/api/roadmap/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-roadmap-secret": secret,
        },
        body: JSON.stringify(seed),
      });
      const data = (await res.json().catch(() => ({}))) as {
        saved?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setSaveError(data.error ?? `Save failed (${res.status}).`);
        return;
      }
      setSaveMessage("Saved to Gist & refreshed live cache");
    } catch {
      setSaveError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  if (!unlocked) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            playClick();
            void verifyAndUnlock(secret);
          }}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-background p-6 shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/40">
              <Lock className="h-4 w-4 text-link" />
            </span>
            <div>
              <h1 className="text-base font-semibold text-foreground">
                Roadmap Owner Editor
              </h1>
              <p className="font-mono text-xs text-muted-foreground">
                Private Gist sync ({source})
              </p>
            </div>
          </div>

          <input
            type="password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Enter ROADMAP_REVALIDATE_SECRET"
            autoFocus
            className="w-full rounded-xl border border-border bg-muted/20 px-3.5 py-2.5 font-mono text-sm text-foreground focus:border-link focus:outline-none"
          />

          {authError && (
            <p className="font-mono text-xs text-red-500">{authError}</p>
          )}

          <div className="flex items-center justify-between gap-2">
            <Link
              href="/roadmap"
              className="font-mono text-xs text-muted-foreground hover:text-foreground"
            >
              ← Back to view
            </Link>
            <button
              type="submit"
              disabled={verifying || !secret.trim()}
              className="rounded-full bg-fd-primary px-4 py-2 text-xs font-bold text-fd-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {verifying ? "Checking..." : "Unlock"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* Sticky Editor Toolbar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-background/95 px-4 py-3 backdrop-blur-xs sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/roadmap"
            onClick={() => playClick()}
            className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            View Roadmap
          </Link>
          <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
            source: {source}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <div className="inline-flex rounded-full border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => {
                playClick();
                setMode("visual");
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                mode === "visual"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ListTree className="h-3.5 w-3.5" />
              Visual
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                setMode("json");
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                mode === "json"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              JSON
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick();
              setSeed(SEED_ROADMAPS);
              setJsonText(JSON.stringify(SEED_ROADMAPS, null, 2));
              setJsonError(null);
              setSaveMessage("Loaded local seed (click Save to push to Gist)");
            }}
            title="Load full local seed into editor"
            className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            Load Seed
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || Boolean(jsonError)}
            className="inline-flex items-center gap-1.5 rounded-full bg-fd-primary px-4 py-1.5 font-bold text-fd-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-[0.96] disabled:opacity-50"
          >
            {saving ? (
              "Saving..."
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                Save to Gist
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              sessionStorage.removeItem(SESSION_KEY);
              setSecret("");
              setUnlocked(false);
            }}
            title="Lock editor"
            className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground"
          >
            <Lock className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {(saveMessage || saveError || jsonError) && (
        <div
          className={`border-b border-line px-4 py-2 text-center font-mono text-xs sm:px-6 ${
            saveError || jsonError
              ? "bg-red-500/10 text-red-500"
              : "bg-led-green/10 text-led-green"
          }`}
        >
          {saveError || jsonError || (
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" />
              {saveMessage}
            </span>
          )}
        </div>
      )}

      <div className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {mode === "json" ? (
          <textarea
            value={jsonText}
            onChange={(e) => handleJsonChange(e.target.value)}
            spellCheck={false}
            className="min-h-[68vh] w-full rounded-2xl border border-border bg-muted/20 p-4 font-mono text-xs leading-relaxed text-foreground focus:border-link focus:outline-none"
          />
        ) : (
          <>
            {/* Track Meta */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-muted/15 p-4 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="font-mono text-xs text-muted-foreground">
                  Roadmap Title
                </span>
                <input
                  type="text"
                  value={doc.title}
                  onChange={(e) =>
                    updateDoc((d) => ({ ...d, title: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium text-foreground focus:border-link focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="font-mono text-xs text-muted-foreground">
                  Subtitle / Description
                </span>
                <input
                  type="text"
                  value={doc.description ?? ""}
                  onChange={(e) =>
                    updateDoc((d) => ({
                      ...d,
                      description: e.target.value || undefined,
                    }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-link focus:outline-none"
                />
              </label>
            </div>

            {/* Core Topics List */}
            <div className="space-y-3">
              {doc.items.map((topic, idx) => {
                const isOpen = Boolean(openTopics[topic.id]);
                const children = topic.children ?? [];

                const move = (dir: -1 | 1) => {
                  const target = idx + dir;
                  if (target < 0 || target >= doc.items.length) return;
                  playClick();
                  updateDoc((d) => {
                    const next = [...d.items];
                    [next[idx], next[target]] = [next[target], next[idx]];
                    return { ...d, items: next };
                  });
                };

                const updateTopic = (updated: RoadmapItem) => {
                  updateDoc((d) => {
                    const next = [...d.items];
                    next[idx] = updated;
                    return { ...d, items: next };
                  });
                };

                return (
                  <div
                    key={topic.id}
                    className="rounded-[14px] border border-border bg-fd-card p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          updateTopic({
                            ...topic,
                            status: nextStatus(topic.status),
                          });
                        }}
                        title="Click to cycle status"
                        className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-xs transition-transform active:scale-[0.96] ${statusClass(topic.status)}`}
                      >
                        {STATUS_LABEL[topic.status]}
                      </button>

                      <input
                        type="text"
                        value={topic.title}
                        onChange={(e) =>
                          updateTopic({ ...topic, title: e.target.value })
                        }
                        className="min-w-[180px] flex-1 rounded-lg border border-border bg-muted/20 px-3 py-1.5 text-sm font-semibold text-foreground focus:border-link focus:outline-none"
                      />

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => move(-1)}
                          disabled={idx === 0}
                          aria-label="Move up"
                          className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(1)}
                          disabled={idx === doc.items.length - 1}
                          aria-label="Move down"
                          className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenTopics((prev) => ({
                              ...prev,
                              [topic.id]: !prev[topic.id],
                            }))
                          }
                          className="rounded-lg border border-border px-2.5 py-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
                        >
                          {isOpen ? "Collapse" : `Edit (${children.length})`}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playClick();
                            updateDoc((d) => ({
                              ...d,
                              items: d.items.filter((_, i) => i !== idx),
                            }));
                          }}
                          aria-label={`Delete ${topic.title}`}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="mt-3 space-y-3 border-t border-border/60 pt-3">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <input
                            type="text"
                            value={topic.phase ?? ""}
                            onChange={(e) =>
                              updateTopic({
                                ...topic,
                                phase: e.target.value || undefined,
                              })
                            }
                            placeholder="Phase header (optional)"
                            className="rounded-lg border border-border bg-muted/20 px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-link focus:outline-none"
                          />
                          <select
                            aria-label="Column group"
                            value={topic.column ?? ""}
                            onChange={(e) =>
                              updateTopic({
                                ...topic,
                                column: e.target.value
                                  ? (Number(e.target.value) as 1 | 2)
                                  : undefined,
                              })
                            }
                            className="rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-muted-foreground"
                          >
                            <option value="">Inherit column</option>
                            <option value="1">Start Column 1</option>
                            <option value="2">Start Column 2</option>
                          </select>
                          <input
                            type="text"
                            value={topic.href ?? ""}
                            onChange={(e) =>
                              updateTopic({
                                ...topic,
                                href: e.target.value.trim()
                                  ? e.target.value
                                  : undefined,
                              })
                            }
                            placeholder="Lab link (/docs/...)"
                            className="rounded-lg border border-border bg-muted/20 px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-link focus:outline-none"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={topic.markdown ?? ""}
                          onChange={(e) =>
                            updateTopic({
                              ...topic,
                              markdown: e.target.value || undefined,
                            })
                          }
                          placeholder="Optional Markdown note shown on the topic card & share page"
                          className="w-full rounded-lg border border-border bg-muted/20 px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-link focus:outline-none"
                        />

                        <div className="space-y-2 border-l-2 border-link/35 pl-3 dark:border-link/40">
                          {children.map((child, cIdx) => (
                            <ChildNodeRow
                              key={child.id}
                              node={child}
                              onChange={(updated) => {
                                const next = [...children];
                                next[cIdx] = updated;
                                updateTopic({ ...topic, children: next });
                              }}
                              onDelete={() =>
                                updateTopic({
                                  ...topic,
                                  children: children.filter(
                                    (_, i) => i !== cIdx,
                                  ),
                                })
                              }
                            />
                          ))}

                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              updateTopic({
                                ...topic,
                                children: [
                                  ...children,
                                  {
                                    id: makeId("group"),
                                    title: "New Skill Group",
                                    kind: "group",
                                    side: "right",
                                    columns: 2,
                                    status: "queued",
                                    children: [
                                      {
                                        id: makeId("skill"),
                                        title: "New Skill",
                                        status: "queued",
                                      },
                                    ],
                                  },
                                ],
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1 font-mono text-xs text-muted-foreground hover:border-link/50 hover:text-foreground"
                          >
                            <Plus className="h-3 w-3" />
                            Add Wing Group / Card
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  playClick();
                  const id = makeId("topic");
                  updateDoc((d) => ({
                    ...d,
                    items: [
                      ...d.items,
                      { id, title: "New Core Topic", status: "queued" },
                    ],
                  }));
                  setOpenTopics((prev) => ({ ...prev, [id]: true }));
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border py-3 font-mono text-xs text-muted-foreground transition-colors hover:border-link/50 hover:text-foreground"
              >
                <Plus className="h-4 w-4" />
                Add Core Topic
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
