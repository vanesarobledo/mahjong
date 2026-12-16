import type { Tile } from "@/types.ts";
import { getTileCentre, type Seat, slotPosition } from "@/utils/wall.ts";
import { type Break, liveWallStacks } from "@/utils/break.ts";
import { STACK_TOLERANCE } from "@/constants/layout.ts";
import { handZoneRect } from "@/utils/hand.ts";
import type { Point } from "@/utils/geometry.ts";

export function tilesInStack(
  tiles: Tile[],
  stack: { seat: Seat; stack: number },
  brk: Break,
  xOffset: number,
): Tile[] {
  const position = slotPosition({ ...stack, layer: "bottom" }, brk);
  const positionCentre = getTileCentre({
    x: position.x + xOffset,
    y: position.y,
  });

  return tiles
    .filter((tile) => {
      const tileCentre = getTileCentre(tile);
      return (
        Math.hypot(
          positionCentre.x - tileCentre.x,
          positionCentre.y - tileCentre.y,
        ) <= STACK_TOLERANCE
      );
    })
    .sort((a, b) => {
      return b.zIndex - a.zIndex;
    });
}

function handVector(seat: Seat): Point {
  let x = 0,
    y = 0;
  if (seat === "East") x = 1;
  if (seat === "South") y = -1;
  if (seat === "West") x = -1;
  if (seat === "North") y = 1;
  return {
    x,
    y,
  };
}

export function liveWallTiles(
  tiles: Tile[],
  brk: Break,
  xOffset: number,
): Tile[] {
  const stacks = liveWallStacks(brk);

  return stacks.flatMap((stack) => {
    return tilesInStack(tiles, stack, brk, xOffset);
  });
}

export function tilesInHand(
  tiles: Tile[],
  seat: Seat,
  xOffset: number,
): Tile[] {
  const hand: Tile[] = [];
  const zone = handZoneRect(seat);
  zone.left += xOffset;
  zone.right += xOffset;

  tiles.forEach((tile) => {
    const centre = getTileCentre({
      x: tile.x,
      y: tile.y,
    });

    if (
      centre.x <= zone.right &&
      centre.x >= zone.left &&
      centre.y <= zone.bottom &&
      centre.y >= zone.top
    ) {
      hand.push(tile);
    }
  });

  const seatVector = handVector(seat);
  hand.sort((a, b) => {
    return seatVector.x * (a.x - b.x) + seatVector.y * (a.y - b.y);
  });

  return hand;
}
