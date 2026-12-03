import type { Seat } from "@/utils/wall.ts";

export type DealTarget = { seat: Seat; handIndex: number }

export function dealPlan(): DealTarget[] {
  return [];
}