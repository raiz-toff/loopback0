"use client";

import { useEffect } from "react";

/**
 * Polyfills `navigator.clipboard` and `window.ClipboardItem` on non-secure HTTP
 * LAN origins (e.g. `http://10.x.x.x:3000`) where the Async Clipboard API is
 * unavailable, without rendering an inline `<script>` tag inside React.
 */
export function ClipboardPolyfill() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!navigator.clipboard) {
      const fallbackClipboard = {
        writeText: (text: string) =>
          new Promise<void>((resolve, reject) => {
            try {
              const ta = document.createElement("textarea");
              ta.value = text;
              ta.style.position = "fixed";
              ta.style.top = "0";
              ta.style.left = "0";
              ta.style.opacity = "0";
              document.body.appendChild(ta);
              ta.focus();
              ta.select();
              const success = document.execCommand("copy");
              document.body.removeChild(ta);
              if (success) resolve();
              else reject(new Error("execCommand copy failed"));
            } catch (err) {
              reject(err);
            }
          }),
        readText: async () => "",
      };

      Object.defineProperty(navigator, "clipboard", {
        value: fallbackClipboard,
        configurable: true,
        writable: true,
      });
    }

    if (typeof window.ClipboardItem === "undefined") {
      class FallbackClipboardItem {
        items: Record<string, string | Blob | PromiseLike<string | Blob>>;
        constructor(
          items: Record<string, string | Blob | PromiseLike<string | Blob>>
        ) {
          this.items = items;
        }
      }

      (
        window as unknown as { ClipboardItem: typeof FallbackClipboardItem }
      ).ClipboardItem = FallbackClipboardItem;

      if (navigator.clipboard && !navigator.clipboard.write) {
        (
          navigator.clipboard as unknown as {
            write: (entries: FallbackClipboardItem[]) => Promise<void>;
          }
        ).write = async (entries: FallbackClipboardItem[]) => {
          const item = entries?.[0]?.items;
          const plain = item?.["text/plain"];
          if (!plain) throw new Error("Nothing to copy");
          const resolved = await Promise.resolve(plain);
          const text =
            typeof resolved === "string" ? resolved : await resolved.text();
          return navigator.clipboard.writeText(text);
        };
      }
    }
  }, []);

  return null;
}

