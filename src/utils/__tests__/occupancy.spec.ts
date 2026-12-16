import { describe, expect, it } from "vitest";
import { liveWallTiles, tilesInHand, tilesInStack } from "@/utils/occupancy.ts";
import type { Tile } from "@/types.ts";
import { type Break, deadWallStacks, liveWallStacks } from "@/utils/break.ts";
import {
  type Layer,
  type Orientation,
  type Seat,
  type Slot,
  tileInSlot,
} from "@/utils/wall.ts";
import {
  STACK_TOLERANCE,
  TABLE_SIZE,
  TILE_HEIGHT,
  TILE_WIDTH,
} from "@/constants/layout.ts";
import { builtWall } from "@/utils/__tests__/fixture.ts";
import { dealPlan } from "@/utils/deal.ts";
import { handSlotPosition, handZoneRect } from "@/utils/hand.ts";
import { SEATS } from "@/constants/rules.ts";

const xOffset = 30;
const defaultBreak: Break = { seat: "East", total: 5 };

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

function dealtHandFixture(offset: number) {
  const { tiles } = builtWall(offset, defaultBreak);
  // Shuffle IDs
  tiles.reverse();

  const liveWallOccupancy = liveWallTiles(tiles, defaultBreak, offset);

  const dealtTiles: Array<{ seat: Seat; handIndex: number; tile: Tile }> = [];
  let lastSeat: Seat | null = null;
  let frontMostTile = 0;

  for (const [i, deal] of dealPlan().entries()) {
    const currentTile = liveWallOccupancy[i];

    if (currentTile === undefined) {
      throw new Error("Error in dealt hand fixture");
    }

    if (lastSeat !== deal.seat) {
      lastSeat = deal.seat;
    }

    dealtTiles.push({
      seat: deal.seat,
      handIndex: deal.handIndex,
      tile: currentTile,
    });


    const position = handSlotPosition(deal.seat, deal.handIndex);
    currentTile.x = position.x + offset;
    currentTile.y = position.y;
    currentTile.orientation = position.orientation;
    currentTile.zIndex = frontMostTile;
    frontMostTile++;
  }

  for (const [_i, slot] of dealtTiles.entries()) {
    slot.tile.isFaceUp = true;
  }

  const dealtIds = new Set(dealtTiles.map((s) => s.tile.id));
  const liveWallIds = new Set(
    liveWallOccupancy.filter((s) => !dealtIds.has(s.id)).map((s) => s.id),
  );
  const deadWallIds = new Set(
    [...tiles]
      .filter((t) => !dealtIds.has(t.id) && !liveWallIds.has(t.id))
      .map((t) => t.id),
  );

  return {
    tiles,
    dealtTiles,
    liveWallIds,
    deadWallIds,
  };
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
      const { tiles, assignment } = builtWall(xOffset, brk);
      const expected = liveWallStacks(brk).flatMap((s) => {
        return [
          tileInSlot(assignment, { ...s, layer: "top" }),
          tileInSlot(assignment, { ...s, layer: "bottom" }),
        ];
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
      const { tiles, assignment } = builtWall(xOffset, brk);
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
    const stackIndexToRemove = 5;

    it.each<{
      description: string;
      removedLayers: Layer[];
      expectedNext: { stackOffset: 0 | 1; layer: Layer };
    }>([
      {
        description: "returns next tile of stack when one tile is removed",
        removedLayers: ["top"],
        expectedNext: { stackOffset: 0, layer: "bottom" },
      },
      {
        description:
          "when one stack is removed, the next stack takes its place",
        removedLayers: ["top", "bottom"],
        expectedNext: { stackOffset: 1, layer: "top" },
      },
    ])("$description", ({ removedLayers, expectedNext }) => {
      const { tiles, assignment } = builtWall(xOffset, defaultBreak);

      const liveStack = liveWallStacks(defaultBreak)[stackIndexToRemove];
      if (liveStack === undefined) {
        throw new Error("Live stack undefined");
      }

      const expectedNextStack =
        liveWallStacks(defaultBreak)[
          stackIndexToRemove + expectedNext.stackOffset
        ];
      if (expectedNextStack === undefined) {
        throw new Error("Live stack undefined");
      }

      const expectedTile = getTile(tiles, assignment, {
        ...expectedNextStack,
        layer: expectedNext.layer,
      });

      const removedTiles = removedLayers.map((layer) =>
        getTile(tiles, assignment, { ...liveStack, layer }),
      );

      // Move the tile(s) off the wall
      removedTiles.forEach((tile) => {
        tile.x += TABLE_SIZE / 2;
        tile.y += TABLE_SIZE / 2;
      });

      const liveWall = liveWallTiles(tiles, defaultBreak, xOffset);

      expect(liveWall.length).toBe(122 - removedTiles.length);
      for (const tile of removedTiles) {
        expect(liveWall).not.toContain(tile);
      }
      expect(liveWall[2 * stackIndexToRemove]).toBe(expectedTile);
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
      const { tiles, assignment } = builtWall(xOffset, defaultBreak);
      const stack: { seat: Seat; stack: number } = { seat: "East", stack: 6 };

      // Get two different tiles to swap
      const assignedTile = getTile(tiles, assignment, {
        ...stack,
        layer: "top",
      });
      const swappedTile = getTile(tiles, assignment, {
        ...differentStack,
        layer: "top",
      });

      // Assert assigned tile is in stack pre-swap
      const baseTilesInStack = tilesInStack(
        tiles,
        stack,
        defaultBreak,
        xOffset,
      );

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
      const { tiles, assignment } = builtWall(xOffset, defaultBreak);
      const baseTilesInStack = tilesInStack(
        tiles,
        stack,
        defaultBreak,
        xOffset,
      );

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
      const { tiles, assignment } = builtWall(xOffset, defaultBreak);
      const baseTilesInStack = tilesInStack(
        tiles,
        stack,
        defaultBreak,
        xOffset,
      );

      expect(baseTilesInStack.length).toBe(2);

      const tile = getTile(tiles, assignment, { ...stack, layer: "top" });
      const bottomTile = getTile(tiles, assignment, {
        ...stack,
        layer: "bottom",
      });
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

      expect(result.map((t) => t.zIndex)).toEqual([
        addedTile.zIndex,
        tile.zIndex,
        bottomTile.zIndex,
      ]);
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
      const { tiles, assignment } = builtWall(xOffset, defaultBreak);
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
    const { tiles, assignment } = builtWall(xOffset, defaultBreak);
    const stack: { seat: Seat; stack: number } = { seat: "West", stack: 1 };
    const tile = getTile(tiles, assignment, { ...stack, layer: "top" });

    // Rotate tile
    tile.orientation += 90;

    const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

    expect(result).toContain(tile);
  });

  it("returns a tile that is face up in a live slot", () => {
    const { tiles, assignment } = builtWall(xOffset, defaultBreak);
    const stack: { seat: Seat; stack: number } = { seat: "West", stack: 1 };
    const tile = getTile(tiles, assignment, { ...stack, layer: "top" });

    // Flip tile
    tile.isFaceUp = true;

    const result = tilesInStack(tiles, stack, defaultBreak, xOffset);

    expect(result).toContain(tile);
  });

  it("returns a tile dropped onto a stack's bottom position with the highest zIndex", () => {
    const { tiles, assignment } = builtWall(xOffset, defaultBreak);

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

    expect(result.map((t) => t.id)).toEqual([
      droppedTile.id,
      topTile.id,
      bottomTile.id,
    ]);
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
      const { tiles, assignment } = builtWall(xOffset, defaultBreak);
      const expected = [
        tileInSlot(assignment, { seat, stack, layer: "top" }),
        tileInSlot(assignment, { seat, stack, layer: "bottom" }),
      ];

      const result = tilesInStack(
        tiles,
        { seat, stack },
        defaultBreak,
        xOffset,
      ).map((tile) => tile.id);

      expect(result).toEqual(expected);
    });
  });
});

describe("tilesInHand", () => {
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
  ])("returns $expected dealt tiles for $seat", ({ seat, expected }) => {
    const { tiles } = dealtHandFixture(xOffset);

    const result = tilesInHand(tiles, seat, xOffset);

    expect(result.length).toBe(expected);
  });

  describe("result follows hand index 0 → 13 for every seat", () => {
    it.each<Seat>(SEATS)("%s", (seat) => {
      const { tiles, dealtTiles } = dealtHandFixture(xOffset);
      const expected = dealtTiles
        .filter((s) => s.seat === seat)
        .sort((a, b) => a.handIndex - b.handIndex)
        .map((s) => s.tile.id);

      const result = tilesInHand(tiles, seat, xOffset).map((t) => t.id);

      expect(result).toEqual(expected);
    });
  });

  describe("returns tiles with centres within zone edge", () => {
    it.each<{
      tileIndex: number;
      offset: number;
      axis: "x" | "y";
      edge: "top" | "left" | "bottom" | "right";
      found: boolean;
    }>([
      {
        tileIndex: 0,
        offset: 1,
        axis: "x",
        edge: "left",
        found: true,
      },
      {
        tileIndex: 0,
        offset: -1,
        axis: "x",
        edge: "left",
        found: false,
      },
      {
        tileIndex: 13,
        offset: 1,
        axis: "x",
        edge: "right",
        found: false,
      },
      {
        tileIndex: 13,
        offset: -1,
        axis: "x",
        edge: "right",
        found: true,
      },
      {
        tileIndex: 0,
        offset: -1,
        axis: "y",
        edge: "top",
        found: false,
      },
      {
        tileIndex: 0,
        offset: 1,
        axis: "y",
        edge: "top",
        found: true,
      },
      {
        tileIndex: 0,
        offset: 1,
        axis: "y",
        edge: "bottom",
        found: false,
      },
      {
        tileIndex: 0,
        offset: -1,
        axis: "y",
        edge: "bottom",
        found: true,
      },
    ])(
      "$edge: tile centre $offset px → found: $found",
      ({ tileIndex, offset, axis, edge, found }) => {
        const { tiles, dealtTiles } = dealtHandFixture(xOffset);
        const expectedLength = found ? 14 : 13;

        const seat = "East";
        const seatTiles = dealtTiles.filter((s) => s.seat === seat);
        const zone = handZoneRect(seat);

        const movedTileSlot = seatTiles[tileIndex];
        if (movedTileSlot === undefined) {
          throw new Error("Error in hand dealt fixture");
        }
        const movedTile = movedTileSlot.tile;
        const centre = axis === "x" ? TILE_WIDTH / 2 : TILE_HEIGHT / 2;

        // Move the tile centre
        movedTile[axis] = zone[edge] - centre + offset;
        movedTile.x += +xOffset;

        const result = tilesInHand(tiles, seat, xOffset);

        expect(result.length).toBe(expectedLength);
        if (found) {
          expect(result).toContain(movedTile);
        } else {
          expect(result).not.toContain(movedTile);
        }
      },
    );
  });

  describe("excludes other tiles", () => {
    it("live wall tiles", () => {
      const seat = "East";
      const { tiles, liveWallIds } = dealtHandFixture(xOffset);

      const result = tilesInHand(tiles, seat, xOffset).map((t) => t.id);

      expect(result.filter((t) => liveWallIds.has(t))).toEqual([]);
    });

    it("dead wall tiles", () => {
      const seat = "East";
      const { tiles, deadWallIds } = dealtHandFixture(xOffset);

      const result = tilesInHand(tiles, seat, xOffset).map((t) => t.id);

      expect(result.filter((t) => deadWallIds.has(t))).toEqual([]);
    });

    describe("tiles in another hand", () => {
      it.each<Seat>(SEATS)("%s", (seat) => {
        const { tiles } = dealtHandFixture(xOffset);

        const handTileIds = tilesInHand(tiles, seat, xOffset).map((t) => t.id);

        let otherHand: number[] = [];
        for (const s of SEATS) {
          if (s === seat) {
            continue;
          }
          otherHand = [
            ...otherHand,
            ...tilesInHand(tiles, s, xOffset).map((t) => t.id),
          ];
        }
        const otherHandTileIds = new Set(otherHand);

        expect(handTileIds.filter((t) => otherHandTileIds.has(t))).toEqual([]);
      });
    });
  });

  function handTileFixture(seat: Seat) {
    const { tiles, dealtTiles } = dealtHandFixture(xOffset);
    const expected = dealtTiles.filter((s) => s.seat === seat)[0];
    if (expected === undefined) {
      throw new Error("Error in hand dealt fixture");
    }
    return {
      tiles,
      expected,
    };
  }

  describe("ignores tile orientation and isFaceUp", () => {
    it.each<{
      seat: Seat;
      orientation: Orientation;
    }>([
      {
        seat: "East",
        orientation: 90,
      },
      {
        seat: "South",
        orientation: 180,
      },
      {
        seat: "North",
        orientation: 270,
      },
      {
        seat: "West",
        orientation: 0,
      },
    ])("$seat", ({ seat, orientation }) => {
      const { tiles, expected } = handTileFixture(seat);

      expected.tile.orientation = orientation;
      expected.tile.isFaceUp = false;

      const result = tilesInHand(tiles, seat, xOffset);

      expect(result).toContain(expected.tile);
    });
  });

  describe("returns a tile between two hand slots", () => {
    it.each<{
      seat: Seat;
      axis: "x" | "y";
      offset: number;
    }>([
      {
        seat: "East",
        axis: "x",
        offset: TILE_WIDTH / 2,
      },
      {
        seat: "South",
        axis: "y",
        offset: -TILE_HEIGHT / 2,
      },
      {
        seat: "West",
        axis: "x",
        offset: -TILE_WIDTH / 2,
      },
      {
        seat: "North",
        axis: "y",
        offset: TILE_HEIGHT / 2,
      },
    ])("$seat", ({ seat, axis, offset }) => {
      const { tiles, expected } = handTileFixture(seat);

      expected.tile[axis] += offset;

      const result = tilesInHand(tiles, seat, xOffset);

      expect(result).toContain(expected.tile);
    });
  });

  it("returns all tiles in a hand zone uncapped", () => {
    const seat = "East";
    const { tiles } = dealtHandFixture(xOffset);

    // Tile IDs 133 and 117 are not in East's hand
    const extraTile1 = tiles.find((t) => t.id === 133);
    const extraTile2 = tiles.find((t) => t.id === 117);

    if (extraTile1 === undefined || extraTile2 === undefined) {
      throw new Error("Error in dealt hand fixture");
    }

    // Move tiles to East's hand
    const handIndex1 = handSlotPosition(seat, 0);
    extraTile1.x = handIndex1.x;
    extraTile1.y = handIndex1.y;
    extraTile1.orientation = handIndex1.orientation;

    const handIndex2 = handSlotPosition(seat, 2);
    extraTile2.x = handIndex2.x;
    extraTile2.y = handIndex2.y;
    extraTile2.orientation = handIndex2.orientation;

    const result = tilesInHand(tiles, seat, xOffset);

    expect(result.length).toBe(16);
    expect(result).toContain(extraTile1);
    expect(result).toContain(extraTile2);
  });

  it("returns no tiles when zone is empty", () => {
    const seat = "East";
    const { tiles, dealtTiles } = dealtHandFixture(xOffset);

    // Move all dealt tiles out of the hand zone
    for (const [_i, slot] of dealtTiles.entries()) {
      slot.tile.y -= TABLE_SIZE;
    }

    const result = tilesInHand(tiles, seat, xOffset);

    expect(result).toEqual([]);
  });

  describe("checks occupancy by xOffset", () => {
    it("returns no tiles when offset is different", () => {
      const seat = "East";
      const offsetA = 0;
      const offsetB = TABLE_SIZE;
      const { tiles } = dealtHandFixture(offsetA);

      const result = tilesInHand(tiles, seat, offsetB);

      expect(result).toEqual([]);
    });
  });
});
