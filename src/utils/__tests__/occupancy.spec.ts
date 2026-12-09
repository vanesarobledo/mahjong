import { describe, expect, it } from "vitest";
import { liveWallTiles, tilesInStack } from "@/utils/occupancy.ts";
import { Tiles } from "@/data/tiles.ts";
import type { Tile } from "@/types.ts";
import { type Break, deadWallStacks, liveWallStacks } from "@/utils/break.ts";
import {
  assignTiles,
  type Seat,
  type Slot,
  slotPosition,
  TABLE_SIZE,
  tileInSlot,
} from "@/utils/wall.ts";
import { STACK_TOLERANCE, TILE_HEIGHT, TILE_WIDTH } from "@/constants.ts";

const xOffset = 30;
const defaultBreak: Break = { seat: "East", total: 5 };

function builtWall(brk: Break, xOffset: number) {
  const baseTiles = Tiles.map((t, index): Tile => {
    return {
      ...t,
      rotationY: 180,
      isFaceUp: false,
      orientation: 0,
      x: 0,
      y: 0,
      zIndex: index,
    };
  });

  const assignment = assignTiles(baseTiles.map((t) => t.id));
  let frontMostTile = 0;

  for (const layer of ["bottom", "top"] as const) {
    baseTiles.forEach((tile) => {
      const slot = assignment.get(tile.id);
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

  return {
    tiles: baseTiles,
    assignment,
  };
}

function getTile(
  tiles: Tile[],
  assignment: Map<number, Slot>,
  slot: Slot,
): Tile {
  const tile = tiles.find((t) => t.id === tileInSlot(assignment, slot));

  if (tile === undefined) {
    throw new Error("Tile not found in slot");
  }

  return tile;
}

describe("liveWallTiles", () => {
  describe("returns 122 tiles on a freshly built and broken wall, in order", () => {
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
      const { tiles, assignment } = builtWall(brk, xOffset);
      const expected = liveWallStacks(brk).flatMap((s) => {
        return [
          tileInSlot(assignment, {...s, layer: "top"}),
          tileInSlot(assignment, {...s, layer: "bottom"}),
        ]
      });

      const liveWall = liveWallTiles(tiles, brk, xOffset);

      expect(liveWall.length).toBe(122);
      expect(liveWall.map((t) => t.id)).toEqual(expected);
    });
  });

  describe("no dead wall tile ever appears", () => {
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
      const { tiles, assignment } = builtWall(brk, xOffset);
      const deadWallIds = deadWallStacks(brk).flatMap((slot) => {
        return [
          tileInSlot(assignment, { ...slot, layer: "top" }),
          tileInSlot(assignment, { ...slot, layer: "bottom" }),
        ];
      });

      // Guard against empty dead wall array
      expect(deadWallIds.length).toBe(14);

      const liveWallIds = liveWallTiles(tiles, brk, xOffset).map(
        (tile) => tile.id,
      );

      const overlap: number[] = [...new Set(liveWallIds)].filter((id) =>
        new Set(deadWallIds).has(id),
      );

      expect(overlap).toEqual([]);
    });
  });

  describe("liveWallTiles skips tiles moved off the wall", () => {


    it("returns next tile of the stack when one tile is removed", () => {
      const k = 5;
      const { tiles, assignment } = builtWall(defaultBreak, xOffset);

      const liveStack = liveWallStacks(defaultBreak)[k];
      if (liveStack === undefined) {
        throw new Error("Live stack undefined");
      }

      const expectedNextTile = getTile(tiles, assignment, {
        ...liveStack,
        layer: "bottom",
      });

      const removedTiles = [
        getTile(tiles, assignment, {
          ...liveStack,
          layer: "top",
        }),
      ];

      // Move tile off the wall
      removedTiles.forEach((tile) => {
        tile.x += TABLE_SIZE / 2;
      });

      const liveWall = liveWallTiles(tiles, defaultBreak, xOffset);

      expect(liveWall.length).toBe(122 - removedTiles.length);
      expect(liveWall).not.toContain(removedTiles);
      expect(liveWall[2 * k]).toEqual(expectedNextTile);
    });

    it("when one stack is removed, the next stack takes its place", () => {
      const k = 5;
      const { tiles, assignment } = builtWall(defaultBreak, xOffset);

      const liveStack = liveWallStacks(defaultBreak)[k];
      if (liveStack === undefined) {
        throw new Error("Live stack undefined");
      }

      const nextLiveStack= liveWallStacks(defaultBreak)[k + 1];
      if (nextLiveStack === undefined) {
        throw new Error("Next stack undefined")
      }

      const expectedNextTile = getTile(tiles, assignment, {
        ...nextLiveStack,
        layer: "top",
      });

      const removedTiles = [
        getTile(tiles, assignment, {
          ...liveStack,
          layer: "top",
        }),
        getTile(tiles, assignment, {
          ...liveStack,
          layer: "bottom",
        }),
      ];

      // Move tiles off the wall
      removedTiles.forEach((tile) => {
        tile.x += TABLE_SIZE / 2;
      });

      const liveWall = liveWallTiles(tiles, defaultBreak, xOffset);

      expect(liveWall.length).toBe(122 - removedTiles.length);
      expect(liveWall).not.toContain(removedTiles);
      expect(liveWall[2 * k]).toEqual(expectedNextTile);
    });
  });
});

describe("tilesInStack", () => {
  describe("returns a tile swapped into a live slot", () => {
    it.each<{
      place: string;
      differentStack: { seat: Seat; stack: number };
    }>([
      {
        place: "from elsewhere in live wall",
        differentStack: {
          seat: "North",
          stack: 7,
        },
      },
      {
        place: "from the dead wall",
        differentStack: {
          seat: "East",
          stack: 5,
        },
      },
    ])("$place", ({ differentStack }) => {
      // Arrange
      const { tiles, assignment } = builtWall(defaultBreak, xOffset);
      const stack: { seat: Seat; stack: number } = { seat: "East", stack: 6 };

      // Get two different tiles to swap
      const assignedTile = getTile(tiles, assignment, { ...stack, layer: "top" });
      const swappedTile = getTile(tiles, assignment, {
        ...differentStack,
        layer: "top",
      });

      // Assert assigned tile is in stack pre-swap
      const baseTilesInStack = tilesInStack(tiles, stack, defaultBreak, xOffset);

      expect(baseTilesInStack).toContain(assignedTile);
      expect(baseTilesInStack).not.toContain(swappedTile);

      // Swap the tiles
      const assignedTileX = assignedTile.x;
      const assignedTileY = assignedTile.y;
      const assignedTileZIndex = assignedTile.zIndex;

      assignedTile.x = swappedTile.x;
      assignedTile.y = swappedTile.y;
      assignedTile.zIndex = swappedTile.zIndex;

      swappedTile.x = assignedTileX;
      swappedTile.y = assignedTileY;
      swappedTile.zIndex = assignedTileZIndex;

      const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

      // Assert tile was swapped
      expect(result).toContain(swappedTile);
      expect(result).not.toContain(assignedTile);
    });
  });

  describe("returns all tiles in the stack by position", () => {
    const stack: { seat: Seat; stack: number } = { seat: "East", stack: 6 };

    it("returns 1 less tile when it is moved off the stack", () => {
      const { tiles, assignment } = builtWall(defaultBreak, xOffset);
      const baseTilesInStack = tilesInStack(tiles, stack, defaultBreak, xOffset);

      expect(baseTilesInStack.length).toBe(2);

      const tile = getTile(tiles, assignment, { ...stack, layer: "top" });

      // Move tile off the stack
      tile.x += TILE_WIDTH * 3;

      const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

      expect(result.length).toBe(1);
      expect(result).not.toContain(tile);
    });

    // A stack is assigned 2 tiles, but there is no restriction on amount of tiles in stack
    it("returns all 3 tiles in a stack, highest zIndex first", () => {
      const { tiles, assignment } = builtWall(defaultBreak, xOffset);
      const baseTilesInStack = tilesInStack(tiles, stack, defaultBreak, xOffset);

      expect(baseTilesInStack.length).toBe(2);

      const tile = getTile(tiles, assignment, { ...stack, layer: "top" });
      const bottomTile = getTile(tiles, assignment, { ...stack, layer: "bottom" });
      const addedTile = getTile(tiles, assignment, {
        seat: "West",
        stack: 1,
        layer: "top",
      });

      // Move tile onto the stack
      addedTile.x = tile.x;
      addedTile.y = tile.y;

      const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

      expect(result.length).toBe(3);
      expect(result).toContain(addedTile);

      expect(result.map((t) => t.zIndex)).toEqual([addedTile.zIndex, tile.zIndex, bottomTile.zIndex]);
    });

    it.each<{
      description: string;
      nudge: number;
      found: boolean;
    }>([
      {
        description: "a tile nudged by STACK_TOLERANCE - 1 px is found",
        nudge: STACK_TOLERANCE - 1,
        found: true,
      },
      {
        description: "a tile nudged by STACK_TOLERANCE + 1 px is not found",
        nudge: STACK_TOLERANCE + 1,
        found: false,
      },
    ])("$description", ({ nudge, found }) => {
      const { tiles, assignment } = builtWall(defaultBreak, xOffset);
      const tile = getTile(tiles, assignment, { ...stack, layer: "bottom" });

      // Nudge tile
      tile.x = tile.x + nudge;

      const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

      if (found) {
        expect(result).toContain(tile);
      } else {
        expect(result).not.toContain(tile);
      }
    });
  });

  it("returns a tile with a different orientation in a live slot", () => {
    const { tiles, assignment } = builtWall(defaultBreak, xOffset);
    const stack: { seat: Seat; stack: number } = { seat: "West", stack: 1 };
    const tile = getTile(tiles, assignment, { ...stack, layer: "top" });

    // Rotate tile
    tile.orientation += 90;

    const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

    expect(result).toContain(tile);
  });

  it("returns a tile that is face up in a live slot", () => {
    const { tiles, assignment } = builtWall(defaultBreak, xOffset);
    const stack: { seat: Seat; stack: number } = { seat: "West", stack: 1 };
    const tile = getTile(tiles, assignment, { ...stack, layer: "top" });

    // Flip tile
    tile.isFaceUp = true;

    const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

    expect(result).toContain(tile);
  });

  it("returns a tile dropped onto a stack's bottom position with the highest zIndex", () => {
    const { tiles, assignment } = builtWall(defaultBreak, xOffset);

    const stack: { seat: Seat; stack: number } = { seat: "West", stack: 1 };
    const differentStack: { seat: Seat; stack: number } = {
      seat: "West",
      stack: 2,
    };

    const topTile = getTile(tiles, assignment, { ...stack, layer: "top" });
    const bottomTile = getTile(tiles, assignment, {
      ...stack,
      layer: "bottom",
    });
    const droppedTile = getTile(tiles, assignment, {
      ...differentStack,
      layer: "top",
    });

    // Drop the tile onto stack's bottom position
    droppedTile.x = bottomTile.x;
    droppedTile.y = bottomTile.y;
    droppedTile.zIndex = topTile.zIndex + 1;

    const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

    expect(result.map((t) => t.id)).toEqual([droppedTile.id, topTile.id, bottomTile.id]);
  });

  describe("returns correct tiles on side wall, where left/top describe the unrotated box", () => {
    it.each<{
      seat: Seat;
      stack: number;
    }>([
      {
        seat: "North",
        stack: 1,
      },
      {
        seat: "South",
        stack: 1,
      },
    ])("$seat", ({ seat, stack }) => {
      const { tiles, assignment } = builtWall(defaultBreak, xOffset);
      const expected = [
        tileInSlot(assignment, { seat, stack, layer: "top" }),
        tileInSlot(assignment, { seat, stack, layer: "bottom" }),
      ];

      const result = tilesInStack(tiles, { seat, stack }, defaultBreak, xOffset).map(
        (tile) => tile.id,
      );

      expect(result).toEqual(expected);
    });
  });
});
