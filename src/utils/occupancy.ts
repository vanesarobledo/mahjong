import type { Tile } from "@/types.ts";
import { getTileCentre, type Seat, slotPosition } from "@/utils/wall.ts";
import { type Break, liveWallStacks } from "@/utils/break.ts";
import { STACK_TOLERANCE } from "@/constants/layout.ts";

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
