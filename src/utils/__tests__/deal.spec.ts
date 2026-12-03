import { describe, expect, it } from "vitest";
import type { Seat } from "@/utils/wall.ts";
import { dealPlan } from "@/utils/deal.ts";

describe("dealPlan", () => {
  it("returns length 53", () => {
    const deal = dealPlan();

    expect(deal.length).toBe(53);
  });

  describe("returns the correct number of slots for each seat", () => {
    it.each<{
      seat: Seat;
      expected: number;
    }>([
      {
        seat: "East",
        expected: 14,
      },
      {
        seat: "South",
        expected: 13,
      },
      {
        seat: "West",
        expected: 13,
      },
      {
        seat: "North",
        expected: 13,
      },
    ])("$seat has $expected slots", ({ seat, expected }) => {
      const seatDeal = dealPlan().filter((t) => t.seat === seat);
      const seatDealIndices = seatDeal.map((t) => t.handIndex);

      expect(new Set(seatDealIndices).size).toBe(expected);
    });
  })

  describe("every slot is filled once", () => {
    it("every (seat, handIndex) pair is unique", () => {
      const deal = dealPlan();
      // Convert objects to strings to test uniqueness
      const keys = deal.map((target) => {
        return `${target.seat},${target.handIndex}`;
      });

      expect(new Set(keys).size).toBe(53);
    });

    it.each<{
      seat: Seat;
      expected: number;
    }>([
      {
        seat: "East",
        expected: 13,
      },
      {
        seat: "South",
        expected: 12,
      },
      {
        seat: "West",
        expected: 12,
      },
      {
        seat: "North",
        expected: 12,
      },
    ])("returns hand indices 0-$expected for $seat", ({seat, expected}) => {
      const handIndices = dealPlan()
        .filter((t) => t.seat === seat)
        .map((t) => t.handIndex);

      const minHandIndex = Math.min(...handIndices);
      const maxHandIndex = Math.max(...handIndices);

      expect(minHandIndex).toBe(0);
      expect(maxHandIndex).toBe(expected);
    });

  })

  // describe.todo("draws in rounds of four");
  //
  // describe.todo("draws single tiles", () => {
  //   // TODO: Test East's first draw
  // });
});