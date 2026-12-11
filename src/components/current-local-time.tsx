"use client";

// Live local time for a fixed timeZone, with a viewer-relative offset note
// ("9h behind") and a tiny analog clock whose hands track the time.
// Adapted from chanhdai.com's CurrentLocalTimeItem (MIT) — client-only, so it
// paints a stable placeholder on first render and fills in after mount.

import { useEffect, useState } from "react";

import { IconBox } from "./overview-item";

export function CurrentLocalTime({ timeZone }: { timeZone: string }) {
  const [time, setTime] = useState("");
  const [diff, setDiff] = useState("");
  const [hands, setHands] = useState(() => clockHandsPath(12, 0));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const update = () => {
      const now = new Date();
      const clock = computeClock(timeZone, now);
      setTime(clock.time);
      setHands(clockHandsPath(clock.hour, clock.minute));
      setDiff(clock.diff);

      // Align next tick to the exact start of the next minute so the clock never lags
      const msUntilNextMinute =
        (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
      timer = setTimeout(update, msUntilNextMinute);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        if (timer) clearTimeout(timer);
        update();
      }
    };

    update();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [timeZone]);

  return (
    <div className="flex items-center gap-4 font-mono text-sm">
      <IconBox>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <circle cx="12" cy="12" r="10" />
          <path d={hands} suppressHydrationWarning />
        </svg>
      </IconBox>
      <div className="text-balance">
        <span suppressHydrationWarning>{time || "—:—"}</span>
        <span className="text-muted-foreground" suppressHydrationWarning>
          {diff}
        </span>
      </div>
    </div>
  );
}

function clockHandsPath(hour: number, minute: number) {
  const h = hour % 12;
  const round = (n: number) => Math.round(n * 1000) / 1000;

  const minuteAngle = (minute / 60) * 2 * Math.PI;
  const hourAngle = ((h + minute / 60) / 12) * 2 * Math.PI;

  const hx = round(12 + 3.6 * Math.sin(hourAngle));
  const hy = round(12 - 3.6 * Math.cos(hourAngle));
  const mx = round(12 + 6 * Math.sin(minuteAngle));
  const my = round(12 - 6 * Math.cos(minuteAngle));

  return `M12 12 L${hx} ${hy} M12 12 L${mx} ${my}`;
}

/**
 * Returns the UTC offset in minutes for `timeZone` at `date` (positive = east of UTC),
 * using `Intl.DateTimeFormat#formatToParts` so it works reliably on iOS Safari & Android
 * without ever parsing locale strings back into `new Date(...)`.
 */
function getTimeZoneOffsetMinutes(timeZone: string, date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );
  const actualUtc = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds(),
  );

  return Math.round((asUtc - actualUtc) / 60_000);
}

function computeClock(timeZone: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(now);

  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "12";
  const minuteStr = parts.find((p) => p.type === "minute")?.value ?? "00";
  const dayPeriod = parts.find((p) => p.type === "dayPeriod")?.value ?? "";
  const time = `${hourStr}:${minuteStr}${dayPeriod ? ` ${dayPeriod}` : ""}`;

  const hour = Number(hourStr);
  const minute = Number(minuteStr);

  const viewerOffset = -now.getTimezoneOffset();
  const targetOffset = getTimeZoneOffsetMinutes(timeZone, now);
  const diffMinutes = targetOffset - viewerOffset;
  const absMinutes = Math.abs(diffMinutes);

  let diff = " // same time";
  if (absMinutes >= 15) {
    const h = Math.floor(absMinutes / 60);
    const m = absMinutes % 60;
    const label = m > 0 ? `${h}h ${m}m` : `${h}h`;
    diff = ` // ${label} ${diffMinutes > 0 ? "ahead" : "behind"}`;
  }

  return { time, hour, minute, diff };
}
