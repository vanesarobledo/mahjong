import type { Break } from "@/utils/break.ts";
import { Tiles } from "@/data/tiles.ts";
import type { Tile } from "@/types.ts";
import { assignTiles, slotPosition } from "@/utils/wall.ts";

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
