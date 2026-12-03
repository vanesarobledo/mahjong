import type { Tile } from "@/types.ts";
import type { Seat } from "@/utils/wall.ts";
import type { Break } from "@/utils/break.ts";

export function tilesInStack(tiles: Tile[], stack: { seat: Seat; stack: number }, brk: Break, xOffset: number): Tile[] {
  // highest zIndex first
  return [];
}

export function liveWallTiles(tiles: Tile[], brk: Break, xOffset: number): Tile[]  {
  // in draw order
  return [];
}