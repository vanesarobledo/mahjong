import { describe, expect, it } from "vitest";
import { liveWallTiles } from "@/utils/occupancy.ts";
import { Tiles } from "@/data/tiles.ts";
import type { Tile } from "@/types.ts";
import type { Break } from "@/utils/break.ts";
import { assignTiles, slotPosition } from "@/utils/wall.ts";

const xOffset = 0;

function tiles(brk?: Break): Tile[] {
  const baseTiles = Tiles.map((t, index): Tile => {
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
  const slots = assignTiles(baseTiles.map((t) => t.id));
  let frontMostTile = 0;

  for (const layer of ["bottom", "top"] as const) {
    baseTiles.forEach((tile) => {
      const slot = slots.get(tile.id);
      if (!slot) throw new Error("Need all 136 tiles");

      const position = slotPosition(slot, brk);

      tile.orientation = position.orientation;
      tile.x = position.x + xOffset;
      tile.y = position.y;

      if (slot.layer === layer) {
        tile.zIndex = frontMostTile;
        frontMostTile++;
      }
    });
  }
  return baseTiles;
}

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
      const liveWall = liveWallTiles(tiles(brk), brk, xOffset);

      expect(liveWall.length).toBe(122);
    });
  });

  it("(temp) test 1 break", () => {
    const brk: Break = { seat: "North", total: 12 };
    const liveWall = liveWallTiles(tiles(brk), brk, xOffset);

    expect(liveWall.length).toBe(122);
  });

  // it.todo("first tile is the top tile of the first live stack");
  //
  // it.todo("second tile is bottom tile of the first live stack");
  //
  // describe.todo("no dead wall tile ever appears", () => {
  //   // TODO: Table test of all breaks and possible dead walls
  // })
});
