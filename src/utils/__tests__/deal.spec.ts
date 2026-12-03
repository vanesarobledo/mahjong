import { describe, it } from "vitest";
import type { Seat } from "@/utils/wall.ts";

describe("dealPlan", () => {
  it.todo("returns length 53");

  it.todo.each<{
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
  ])("$seat has $expected slots", () => {});

  it.todo("every (seat, handIndex) pair is unique", () => {
    // TODO: Test uniqueness
    // TODO: assert range on handIndex (0 - 13)
  })

  describe.todo("draws in rounds of four");

  describe.todo("draws single tiles", () => {
    // TODO: Test East's first draw
  });
});