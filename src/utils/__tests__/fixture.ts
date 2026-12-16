import type { Break } from "@/utils/break.ts";
import { Tiles } from "@/data/tiles.ts";
import type { Tile } from "@/types.ts";
import { assignTiles, type Seat, slotPosition } from "@/utils/wall.ts";
import { liveWallTiles } from "@/utils/occupancy.ts";
import { dealPlan } from "@/utils/deal.ts";
import { handSlotPosition } from "@/utils/hand.ts";

export const DEFAULT_BREAK: Break = { seat: "East", total: 5 };

export function builtWall(xOffset: number, brk?: Break) {
  const baseTiles = Tiles.map((t, index): Tile => {
    return {
      ...t,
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
export function dealtHandFixture(offset: number) {
  const { tiles } = builtWall(offset, DEFAULT_BREAK);
  // Shuffle IDs
  tiles.reverse();

  const liveWallOccupancy = liveWallTiles(tiles, DEFAULT_BREAK, offset);

  const dealtTiles: Array<{ seat: Seat; handIndex: number; tile: Tile }> = [];
  let frontMostTile = 0;

  for (const [i, deal] of dealPlan().entries()) {
    const currentTile = liveWallOccupancy[i];

    if (currentTile === undefined) {
      throw new Error("Error in dealt hand fixture");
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

  for (const slot of dealtTiles) {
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

export function handTileFixture(
  seat: Seat,
  offset: number,
  shuffledIds: Array<number>,
): Tile[] {
  const { tiles } = builtWall(offset, DEFAULT_BREAK);
  const shuffledTiles = shuffledIds.map((id) => tiles.find((t) => t.id === id));

  const handTiles: Tile[] = [];
  for (const [i, deal] of dealPlan()
    .filter((s) => s.seat === seat)
    .entries()) {
    const currentTile = shuffledTiles[i];

    if (currentTile === undefined) {
      break;
    }

    handTiles.push(currentTile);

    const position = handSlotPosition(deal.seat, deal.handIndex);
    currentTile.x = position.x + offset;
    currentTile.y = position.y;
    currentTile.orientation = position.orientation;
    currentTile.zIndex = 1;
  }

  return handTiles;
}
