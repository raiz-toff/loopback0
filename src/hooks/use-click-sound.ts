"use client";

import { useCallback } from "react";
import { playClickSound } from "@/lib/soundcn/sound-engine";

export function useClickSound(options?: { volume?: number }) {
  const volume = options?.volume;
  const play = useCallback(() => {
    void playClickSound(volume !== undefined ? { volume } : undefined);
  }, [volume]);

  return [play] as const;
}
