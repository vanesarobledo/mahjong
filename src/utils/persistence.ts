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
    brk: brk === undefined ? null : brk,
    tableOriginX,
    handsDealt,
    tiles,
  };
}

export function serialize(table: SavedTable): string {
  return JSON.stringify(table);
}

function isSavedTable (table: unknown): table is SavedTable {
  return typeof table === "object" && table !== null &&
    "version" in table &&
    "brk" in table &&
    "tableOriginX" in table &&
    "handsDealt" in table &&
    "tiles" in table;
}

export function parseSaved(raw: string | null): SavedTable | null {
  // TODO: Check for the following:
  //  - The string is valid JSON, and the parsed value is a plain object (not null or an array).
  //  - version === SAVE_VERSION
  //  - tiles.length === Tiles.length
  //  - tiles.id 0-135, exactly once
  //  - validate for each tile: x, y, zIndex are finite (Number.isFinite), isFaceUp is a boolean, and orientation is Orientation
  //  - brk is null or { total, seat } with total = 2 to 12 and seat = Seat
  //  - tableOriginX Number.isFinite
  //  - handsDealt is a boolean
  //  - handsDealt === false when brk === null

  if (raw === null) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);

    if (!isSavedTable(parsed)) {
      return null;
    }

    if (parsed.version !== SAVE_VERSION) {
      return null;
    }

    return parsed;
  }
  catch (e) {
    return null;
  }
}

export function applySaved(tiles: Tile[], saved: SavedTile[]): number {
  return 0;
}