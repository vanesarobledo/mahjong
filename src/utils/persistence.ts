import type { Tile } from "@/types.ts";
import type { Break } from "@/utils/break.ts";
import { Tiles } from "@/data/tiles.ts";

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

export function toSaved(
  tiles: Tile[],
  brk: Break | null,
  tableOriginX: number,
  handsDealt: boolean,
): SavedTable {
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

function isSavedTable(table: unknown): table is SavedTable {
  return (
    typeof table === "object" &&
    table !== null &&
    "version" in table &&
    "brk" in table &&
    "tableOriginX" in table &&
    "handsDealt" in table &&
    "tiles" in table
  );
}

function isTile(tile: unknown): tile is Tile {
  return (
    typeof tile === "object" &&
    tile !== null &&
    "x" in tile &&
    typeof (tile as Tile).x === "number" &&
    "y" in tile &&
    typeof (tile as Tile).y === "number" &&
    "zIndex" in tile &&
    typeof (tile as Tile).zIndex === "number" &&
    "isFaceUp" in tile &&
    typeof (tile as Tile).isFaceUp === "boolean" &&
    "orientation" in tile &&
    typeof (tile as Tile).orientation === "number"
  );
}

export function parseSaved(raw: string | null): SavedTable | null {
  // TODO: Check for the following:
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

    if (parsed.tiles.length !== Tiles.length) {
      return null;
    }

    const tileIds = parsed.tiles.map((t) => t.id);

    if (
      new Set(tileIds).size !== Tiles.length ||
      Math.min(...tileIds) !== 0 ||
      Math.max(...tileIds) !== 135
    ) {
      return null;
    }

    for (const tile of parsed.tiles) {
      if (!isTile(tile)) {
        return null;
      }

      if (
        !Number.isFinite(tile.x) ||
        !Number.isFinite(tile.y) ||
        !Number.isFinite(tile.zIndex)
      ) {
        return null;
      }

      if (
        tile.orientation !== 0 &&
        tile.orientation !== 90 &&
        tile.orientation !== 180 &&
        tile.orientation !== 270
      ) {
        return null;
      }
    }

    return parsed;
  } catch (e) {
    return null;
  }
}

export function applySaved(tiles: Tile[], saved: SavedTile[]): number {
  return 0;
}
