import type { Seat } from "@/utils/wall.ts";

export type DealTarget = { seat: Seat; handIndex: number };

export const dealPlan = (): DealTarget[] => {
  let plan: DealTarget[] = [];

  // Deal three sets of four to each seat
  for (let round = 0; round < 3; round++) {
    for (const seat of ["East", "South", "West", "North"] as const) {
      for (let i = 0; i < 4; i++) {
        const handIndex = round * 4 + i;
        plan.push({
          seat,
          handIndex,
        });
      }
    }
  }

  // Draw 1 more tile each for each seat
  for (const seat of ["East", "South", "West", "North"] as const) {
    plan.push({ seat, handIndex: 12 });
  }

  // East's draw
  plan.push({ seat: "East", handIndex: 13 });

  return plan;
};
