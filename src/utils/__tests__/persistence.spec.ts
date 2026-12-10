import { describe, expect, it } from "vitest";
import type { Break } from "@/utils/break.ts";
import { parseSaved, serialize, toSaved } from "@/utils/persistence.ts";
import { builtWall } from "@/utils/__tests__/occupancy.spec.ts";

describe("parseSaved", () => {
  describe("parseSaved deep equals toSaved", () => {
    it.todo.each<{
      description: string;
      brk: Break | null;
    }>([
      {
        description: "with break set",
        brk: { seat: "South", total: 2 },
      },
      {
        description: "with no break set",
        brk: null,
      },
    ])("$description", ({ brk }) => {
      const xOffset = 100;
      let normalizedBreak = undefined;
      if (brk !== null) {
        normalizedBreak = brk;
      }
      const { tiles } = builtWall(xOffset, normalizedBreak);

      const parse = parseSaved(serialize(toSaved(tiles, brk, xOffset, false)));
      const saved = toSaved(tiles, brk, xOffset, false);

      expect(parse).toEqual(saved);
    });
  });
});