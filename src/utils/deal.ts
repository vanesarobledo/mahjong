import type { Seat } from "@/utils/wall.ts";
import { HAND_SIZE, SEATS } from "@/constants/rules.ts";

export type DealTarget = { seat: Seat; handIndex: number };

export const dealPlan = (): DealTarget[] => {
  let plan: DealTarget[] = [];

  // Deal three sets of four to each seat
  for (let round = 0; round < 3; round++) {
    for (const seat of SEATS) {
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
  for (const seat of SEATS) {
    plan.push({ seat, handIndex: HAND_SIZE - 1 });
  }

  // East's draw
  plan.push({ seat: "East", handIndex: HAND_SIZE });

  return plan;
};
