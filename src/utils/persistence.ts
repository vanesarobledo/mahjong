import type { Tile } from "@/types.ts";
import type { Break } from "@/utils/break.ts";

export const STORAGE_KEY = "mahjong:table";
export const SAVE_VERSION = 1;

export type SavedTile = Pick<
  Tile,
  "id" | "x" | "y" | "isFaceUp" | "zIndex" | "orientation"
>;

export type SavedTable = {
  version: typeof SAVE_VERSION;
  brk: Break | null;
  tableOriginX: number;
  handsDealt: boolean;
  tiles: SavedTile[];
};

export function toSaved(tiles: Tile[], brk: Break | null, tableOriginX: number, handsDealt: boolean): SavedTable {
  return {
    version: 1,
    brk: null,
    tableOriginX: 0,
    handsDealt: false,
    tiles: [],
  };
}

export function serialize(table: SavedTable): string {
  return '';
}

export function parseSaved(raw: string | null): SavedTable | null {
  return null;
}

export function applySaved(tiles: Tile[], saved: SavedTile[]): number {
  return 0;
}