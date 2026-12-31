// Resilient Web Audio API sound engine (inspired by chanhdai.com & soundcn)
// Handles zero-latency buffer playback, user gesture unlocking, and synthetic fallback.

const CLICK_SOFT_DATA_URI =
  "data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYyLjMuMTAwAAAAAAAAAAAAAAD/+1DAAAAAAAAAAAAAAAAAAAAAAABJbmZvAAAADwAAAAIAAAJxAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr//////////////////////////////////////////////////////////////////wAAAABMYXZjNjIuMTEAAAAAAAAAAAAAAAAkBYYAAAAAAAACcU7MYgYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//tQxAAACghZUlTHgAGDlWufHzAAAVWgJg3EszX3mlF95pSk7enve+GBDEMNMg4R8BLACwAsA7BVjjOhDEMQxWKx5EcJwfB/KBiU8/wI7QH+BHaA/ynv6PB8/LgQEMgD78CHO/oGiAIBAQBAYFAA1hDi4z22DmJ7Et+PSEd1f8Y4PmLI5uDYKAWyCmBlSZJ3gAmD0RBEUDS/HKFzC5iZIr/5FTIvE0Yl3/8ipkXi8Yl0u/xEFQVER7/WCoiCoKiL/4VBURPOqgAQuacbblgZh//7UsQEg8aUBv9cMIAgAAA0gAAABIKqErhFDZUNQ7PRK4S8s8r1HiuGlHuSnenrcW9yvO/PcFflep5XqPKfrO9NTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";

let audioContext: AudioContext | null = null;
const bufferCache = new Map<string, AudioBuffer>();
const SOUND_STORAGE_KEY = "rn:sound-enabled";
const soundListeners = new Set<() => void>();

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "1" : "0");
  } catch {}
  for (const fn of soundListeners) fn();
}

export function toggleSoundEnabled(): boolean {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  return next;
}

export function subscribeSoundPreference(listener: () => void): () => void {
  soundListeners.add(listener);
  return () => {
    soundListeners.delete(listener);
  };
}

export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioContext = new AudioCtx();
    }
  }
  return audioContext;
}

// Global unlock on initial user gesture (pointerdown / keydown)
if (typeof window !== "undefined") {
  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume();
    }
  };
  window.addEventListener("pointerdown", unlock, { passive: true, capture: true });
  window.addEventListener("keydown", unlock, { passive: true, capture: true });
}

export async function decodeAudioData(dataUri: string): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(dataUri);
  if (cached) return cached;

  const ctx = getAudioContext();
  if (!ctx) return null;

  try {
    const base64 = dataUri.split(",")[1];
    if (!base64) return null;
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
    bufferCache.set(dataUri, audioBuffer);
    return audioBuffer;
  } catch {
    return null;
  }
}

/**
 * Fast synthetic micro-tap synthesized via Web Audio oscillator.
 * Guarantees crisp tactile sound even if asset decoding is delayed or unsupported.
 */
export function playSyntheticTap(volume = 0.5) {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.02);

    gain.gain.setValueAtTime(Math.min(volume * 0.4, 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.022);
  } catch {
    // Ignore audio graph errors
  }
}

/**
 * Primary UI click sound — Kenney click-soft from soundcn, decoded into Web Audio buffer.
 */
export async function playClickSound(options?: { volume?: number }) {
  if (!isSoundEnabled()) return;
  const volume = options?.volume ?? 0.6;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      // Browser policy fallback
    }
  }

  try {
    const buffer = await decodeAudioData(CLICK_SOFT_DATA_URI);
    if (buffer) {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    }
  } catch {
    // Fall back to synthetic tap
  }

  playSyntheticTap(volume);
}

/**
 * Tactile two-stage polycarbonate RJ45 modular clip snap (housing seat + latch lock),
 * timed to the View Transition port detent when toggling themes.
 */
export function playRj45LatchSound(volume = 0.36) {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  try {
    const now = ctx.currentTime;

    // 1. Subtle housing seat thud
    const seatOsc = ctx.createOscillator();
    const seatGain = ctx.createGain();
    seatOsc.type = "triangle";
    seatOsc.frequency.setValueAtTime(520, now);
    seatOsc.frequency.exponentialRampToValueAtTime(120, now + 0.016);
    seatGain.gain.setValueAtTime(Math.min(volume * 0.28, 1), now);
    seatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
    seatOsc.connect(seatGain);
    seatGain.connect(ctx.destination);
    seatOsc.start(now);
    seatOsc.stop(now + 0.018);

    // 2. Crisp polycarbonate retention-tab click 22ms later
    const latchAt = now + 0.022;
    const latchOsc = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latchOsc.type = "sine";
    latchOsc.frequency.setValueAtTime(1750, latchAt);
    latchOsc.frequency.exponentialRampToValueAtTime(290, latchAt + 0.018);
    latchGain.gain.setValueAtTime(Math.min(volume * 0.42, 1), latchAt);
    latchGain.gain.exponentialRampToValueAtTime(0.001, latchAt + 0.018);
    latchOsc.connect(latchGain);
    latchGain.connect(ctx.destination);
    latchOsc.start(latchAt);
    latchOsc.stop(latchAt + 0.02);
  } catch {
    // Ignore audio graph errors
  }
}

/**
 * Silky harmonic chime for copy actions (like Apple / Chánh Đại success chime)
 */
export function playSilkyChime(volume = 0.4) {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  try {
    const now = ctx.currentTime;
    [880, 1318.5].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume * 0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    });
  } catch {}
}

/**
 * Silky smooth copy feedback sound — replaces the harsh tick-tick click.
 */
export async function playCopySuccessSound(volume = 0.4) {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {}
  }
  try {
    const { U_MINI_MAP_OPEN_DATA_URI } = await import("./u-mini-map-open");
    const buffer = await decodeAudioData(U_MINI_MAP_OPEN_DATA_URI);
    if (buffer) {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    }
  } catch {}
  playSilkyChime(volume);
}

