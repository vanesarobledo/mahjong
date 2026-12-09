import { describe, expect, it } from "vitest";
import type { Seat } from "@/utils/wall.ts";
import { dealPlan } from "@/utils/deal.ts";

describe("dealPlan", () => {
  const deal = dealPlan();

  it("returns length 53", () => {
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
  });

  describe("every slot is filled once", () => {
    it("every (seat, handIndex) pair is unique", () => {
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
    ])("returns hand indices 0-$expected for $seat", ({ seat, expected }) => {
      const handIndices = deal
        .filter((t) => t.seat === seat)
        .map((t) => t.handIndex);

      const minHandIndex = Math.min(...handIndices);
      const maxHandIndex = Math.max(...handIndices);

      expect(minHandIndex).toBe(0);
      expect(maxHandIndex).toBe(expected);
    });
  });

  describe("draws in rounds of four", () => {
    it.each<{
      seat: Seat;
      drawStart: number;
      drawEnd: number;
      expectedStart: number;
      expectedEnd: number;
    }>([
      {
        seat: "East",
        drawStart: 0,
        drawEnd: 3,
        expectedStart: 0,
        expectedEnd: 3,
      },
      {
        seat: "South",
        drawStart: 4,
        drawEnd: 7,
        expectedStart: 0,
        expectedEnd: 3,
      },
      {
        seat: "North",
        drawStart: 12,
        drawEnd: 15,
        expectedStart: 0,
        expectedEnd: 3,
      },
      {
        seat: "East",
        drawStart: 16,
        drawEnd: 19,
        expectedStart: 4,
        expectedEnd: 7,
      },
    ])(
      "draws $drawStart-$drawEnd are $seat $expectedStart-$expectedEnd",
      ({ seat, drawStart, drawEnd, expectedStart, expectedEnd }) => {
        let draws = [];
        for (let i = drawStart; i <= drawEnd; i++) {
          draws.push(deal[i]);
        }

        expect(draws[0]).toEqual({ seat, handIndex: expectedStart });
        expect(draws[draws.length - 1]).toEqual({
          seat,
          handIndex: expectedEnd,
        });
      },
    );
  });

  describe("draws single tiles after drawing rounds of four", () => {
    it.each<{
      draw: number;
      seat: Seat;
    }>([
      {
        draw: 48,
        seat: "East",
      },
      {
        draw: 49,
        seat: "South",
      },
      {
        draw: 50,
        seat: "West",
      },
      {
        draw: 51,
        seat: "North",
      },
    ])("draw $draw is $seat 12", ({ draw, seat }) => {
      expect(deal[draw]).toEqual({ seat, handIndex: 12 });
    });

    it("draw 52 is East's first draw", () => {
      expect(deal[52]).toEqual({ seat: "East", handIndex: 13 });
    });
  });
});
