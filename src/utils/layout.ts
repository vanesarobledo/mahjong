import type { Tile } from "@/types.ts";
import type { Point } from "@/utils/geometry.ts";
import {
  TILE_HEIGHT,
  TILE_PADDING,
  TILE_WIDTH,
  TILES_PER_ROW,
} from "@/constants/layout.ts";
import { shuffle } from "@/utils/shuffle.ts";

const LEFT_MARGIN = 10;

export function getInitializedPosition(index: number): Point {
  const TILE_SPACING_X = TILE_WIDTH + (TILE_PADDING - 1);
  const TILE_SPACING_Y = TILE_HEIGHT;
  const col = index % TILES_PER_ROW;
  const row = Math.floor(index / TILES_PER_ROW);
  return {
    x: LEFT_MARGIN + col * TILE_SPACING_X,
    y: row * TILE_SPACING_Y,
  };
}

export function orderTiles(tiles: Tile[]) {
  // Assumes tile index = tile ID in tiles
  tiles.forEach((tile) => {
    const pos = getInitializedPosition(tile.id);
    tile.orientation = 0;
    tile.isFaceUp = true;
    tile.x = pos.x;
    tile.y = pos.y;
    tile.zIndex = tile.id;
  });
}

export function shuffleTiles(
  tiles: Tile[],
  boardWidth: number,
  boardHeight: number,
) {
  shuffle(tiles);

  tiles.forEach((tile) => {
    tile.isFaceUp = false;
    tile.orientation = 0;
    tile.x = Math.random() * (boardWidth - TILE_WIDTH);
    tile.y = Math.random() * (boardHeight - TILE_HEIGHT);
    tile.zIndex = tile.id;
  });
}
