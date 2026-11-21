"use client";

import { Children, isValidElement, useEffect, useRef, type ComponentProps, type ReactElement } from "react";
import { usePathname } from "next/navigation";
import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/cn";

// Ticked lab steps live in this browser only: { "/docs/labs/...": ["<list>.<step>:<text>", ...] }.
const KEY = "lab-steps";
const EVENT = "lab-steps-change";

function read(): Record<string, string[]> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return value && typeof value === "object" ? (value as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

/**
 * A step's identity: its list's position on the page, its position in the list, and the start
 * of its own sentence. All three come from the rendered page, never from React children (those
 * can arrive from the server as unresolved references, which once gave every step the same
 * empty identity, so one tick ticked them all). The position keeps steps with the same wording
 * apart; the text stops a tick from moving to another step when the guide is edited.
 *
 * @param step - The step's `li`.
 * @returns The identity, or "" when the step is not inside a lab list.
 */
function stepKey(step: HTMLElement): string {
  const list = step.closest("ol.lab-steps");
  if (!list) return "";
  const lists = [...document.querySelectorAll("ol.lab-steps")];
  const steps = [...list.querySelectorAll(":scope > li.lab-step")];
  // The step's sentence: its text up to the first block (code, picture, table, note).
  let text = "";
  for (const node of step.childNodes) {
    if (node instanceof HTMLElement) {
      if (node.classList.contains("lab-step-mark")) continue;
      if (node.tagName === "P") {
        text += node.textContent ?? "";
        break;
      }
      if (/^(DIV|FIGURE|PRE|TABLE|UL|OL|BLOCKQUOTE|IMG)$/.test(node.tagName)) break;
    }
    text += node.textContent ?? "";
  }
  return `${lists.indexOf(list)}.${steps.indexOf(step)}:${text.replace(/\s+/g, " ").trim().slice(0, 80)}`;
}

function toggle(path: string, key: string) {
  if (!key) return;
  const all = read();
  const done = new Set(all[path] ?? []);
  if (done.has(key)) done.delete(key);
  else done.add(key);
  all[path] = [...done];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // storage blocked: the tick just doesn't persist
  }
  window.dispatchEvent(new Event(EVENT));
}

/**
 * MDX `ol` for lab guides: each numbered step's number is a button that ticks the step off, so a
 * reader working through the lab on real gear can keep their place.
 *
 * Side effects: ticks persist per page in this browser (`localStorage`), never anywhere else.
 * The ticked state is applied to the rendered list after mount (the `is-done` class and
 * `aria-pressed`), so the server and the first client render always match.
 *
 * @param props - The ordered list's props from MDX; `start` sets the first number.
 * @returns The list with tickable steps.
 */
export function LabSteps({ children, start, className, ...props }: ComponentProps<"ol">) {
  const path = usePathname() ?? "";
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const apply = () => {
      const done = new Set(read()[path] ?? []);
      for (const step of list.querySelectorAll<HTMLElement>(":scope > li.lab-step")) {
        const isDone = done.has(stepKey(step));
        step.classList.toggle("is-done", isDone);
        step.querySelector(":scope > .lab-step-mark")?.setAttribute("aria-pressed", String(isDone));
      }
    };
    apply();
    window.addEventListener(EVENT, apply);
    window.addEventListener("storage", apply);
    return () => {
      window.removeEventListener(EVENT, apply);
      window.removeEventListener("storage", apply);
    };
  }, [path]);

  const items = Children.toArray(children).filter((child): child is ReactElement<ComponentProps<"li">> =>
    isValidElement<ComponentProps<"li">>(child),
  );
  return (
    <ol {...props} ref={listRef} start={start} className={cn("lab-steps", className)}>
      {items.map((child, i) => {
        const n = (start ?? 1) + i;
        const { children: body, className: itemClass, ...itemProps } = child.props;
        return (
          <li key={child.key ?? i} {...itemProps} className={cn("lab-step", itemClass)}>
            <button
              type="button"
              className="lab-step-mark"
              aria-pressed="false"
              aria-label={`Step ${n} done`}
              onClick={(e) => {
                const step = e.currentTarget.closest<HTMLElement>("li.lab-step");
                if (step) toggle(path, stepKey(step));
              }}
            >
              <span className="lab-step-num">{n}</span>
              <CheckIcon className="lab-step-check" strokeWidth={2.5} aria-hidden />
            </button>
            {Children.toArray(body)}
          </li>
        );
      })}
    </ol>
  );
}
