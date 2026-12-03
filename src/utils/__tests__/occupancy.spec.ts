import { describe, expect, it } from "vitest";
import { liveWallTiles } from "@/utils/occupancy.ts";
import { Tiles } from "@/data/tiles.ts";
import type { Tile } from "@/types.ts";
import type { Break } from "@/utils/break.ts";

const tiles = Tiles.map((t, index): Tile => {
  return {
    ...t,
    rotationY: 0,
    isFaceUp: true,
    orientation: 0,
    x: 0,
    y: 0,
    zIndex: index,
  };
});

const xOffset = 0;

describe("liveWallTiles", () => {
  describe("returns 122 tiles on a freshly bult and broken wall", () => {
    it.each<Break>([
      {
        seat: "South",
        total: 2,
      },
      {
        seat: "West",
        total: 3,
      },
      {
        seat: "North",
        total: 4,
      },
      {
        seat: "East",
        total: 5,
      },
      {
        seat: "South",
        total: 6,
      },
      {
        seat: "West",
        total: 7,
      },
      {
        seat: "North",
        total: 8,
      },
      {
        seat: "East",
        total: 9,
      },
      {
        seat: "South",
        total: 10,
      },
      {
        seat: "West",
        total: 11,
      },
      {
        seat: "North",
        total: 12,
      },
    ])("$seat $total", (brk) => {
      const liveWall = liveWallTiles(tiles, brk, xOffset);

      expect(liveWall.length).toBe(122);
    });
  });

  // it.todo("first tile is the top tile of the first live stack");
  //
  // it.todo("second tile is bottom tile of the first live stack");
  //
  // describe.todo("no dead wall tile ever appears", () => {
  //   // TODO: Table test of all breaks and possible dead walls
  // })
});
