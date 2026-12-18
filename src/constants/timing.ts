import type { Phase } from "@/composables/useWall.ts";

// Wall
export const BUILD_SLIDE_MS = 600;
export const DICE_REVEAL_MS = 400;
export const BREAK_MS = 400;
export const BUILD_STAGGER_MS = 3;

// Dealing Hands
export const DEAL_STEP_MS = 200;
export const DEAL_STAGGER_MS = 30;

// Sorting Hands
export const SORT_MS = 200;
export const SORT_STAGGER_MS = 30;

// Lookup
export const SLIDE_MS: Record<Phase, number> = {
  building: BUILD_SLIDE_MS,
  breaking: BREAK_MS,
  dealing: DEAL_STEP_MS,
  sorting: SORT_MS,
  rolling: 0,
  idle: 0,
};
