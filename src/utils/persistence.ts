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
  const savedTiles = tiles.map((tile) => {
    return {
      id: tile.id,
      x: tile.x,
      y: tile.y,
      isFaceUp: tile.isFaceUp,
      zIndex: tile.zIndex,
      orientation: tile.orientation,
    };
  });

  return {
    version: SAVE_VERSION,
    brk,
    tableOriginX,
    handsDealt,
    tiles: savedTiles,
  };
}

export function serialize(table: SavedTable | null): string {
  if (table === null) {
    return JSON.stringify("null");
  }
  return JSON.stringify(table);
}

function isSavedTable(table: unknown): table is SavedTable {
  return (
    typeof table === "object" &&
    table !== null &&
    "version" in table &&
    typeof (table as SavedTable).version === "number" &&
    "brk" in table &&
    "tableOriginX" in table &&
    typeof (table as SavedTable).tableOriginX === "number" &&
    Number.isFinite((table as SavedTable).tableOriginX) &&
    "handsDealt" in table &&
    typeof (table as SavedTable).handsDealt === "boolean" &&
    "tiles" in table &&
    Array.isArray((table as SavedTable).tiles)
  );
}

function isTile(tile: unknown): tile is SavedTile {
  return (
    typeof tile === "object" &&
    tile !== null &&
    "id" in tile &&
    typeof (tile as Tile).id === "number" &&
    Number.isInteger((tile as Tile).id) &&
    "x" in tile &&
    typeof (tile as Tile).x === "number" &&
    "y" in tile &&
    typeof (tile as Tile).y === "number" &&
    "zIndex" in tile &&
    typeof (tile as Tile).zIndex === "number" &&
    "isFaceUp" in tile &&
    Number.isFinite(tile.x) &&
    Number.isFinite(tile.y) &&
    Number.isFinite(tile.zIndex) &&
    typeof (tile as Tile).isFaceUp === "boolean" &&
    "orientation" in tile &&
    typeof (tile as Tile).orientation === "number" &&
    (tile.orientation === 0 ||
      (tile as Tile).orientation === 90 ||
      (tile as Tile).orientation === 180 ||
      (tile as Tile).orientation === 270)
  );
}

function isValidTileIds(tileIds: Array<number>) {
  return !(
    new Set(tileIds).size !== Tiles.length ||
    Math.min(...tileIds) !== 0 ||
    Math.max(...tileIds) !== 135
  );
}

function isValidTileset(tiles: Array<object>): boolean {
  for (const tile of tiles) {
    if (!isTile(tile)) {
      return false;
    }
  }

  return true;
}

function isValidBreak(brk: object | null): boolean {
  if (brk === null) {
    return true;
  }

  return (
    typeof brk === "object" &&
    "total" in brk &&
    typeof (brk as Break).total === "number" &&
    Number.isInteger((brk as Break).total) &&
    (brk as Break).total >= 2 &&
    (brk as Break).total <= 12 &&
    "seat" in brk &&
    ((brk as Break).seat === "East" ||
      (brk as Break).seat === "South" ||
      (brk as Break).seat === "North" ||
      (brk as Break).seat === "West")
  );
}

function isValidSavedTable(parsed: object): boolean {
  if (!isSavedTable(parsed)) {
    return false;
  }

  if (parsed.version !== SAVE_VERSION) {
    return false;
  }

  if (parsed.tiles.length !== Tiles.length) {
    return false;
  }

  const tileIds = parsed.tiles.map((t) => t.id);

  if (!isValidTileIds(tileIds)) {
    return false;
  }

  if (!isValidTileset(parsed.tiles)) {
    return false;
  }

  if (!isValidBreak(parsed.brk)) {
    return false;
  }

  if (parsed.brk === null && parsed.handsDealt) {
    return false;
  }

  return true;
}

export function parseSaved(raw: string | null): SavedTable | null {
  if (raw === null) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);

    if (!isValidSavedTable(parsed)) {
      return null;
    }

    return parsed;
  } catch (e) {
    return null;
  }
}

export function applySaved(tiles: Tile[], saved: SavedTile[]): number {
  for (const tile of tiles) {
    const savedTile = saved.find((s) => s.id === tile.id);
    if (savedTile === undefined) {
      throw new Error("Tile data invalid");
    }

    tile.x = savedTile.x;
    tile.y = savedTile.y;
    tile.zIndex = savedTile.zIndex;
    tile.orientation = savedTile.orientation;
    tile.isFaceUp = savedTile.isFaceUp;
  }

  // Normalize zIndex to 0-135
  const sortedTiles = [...tiles].sort((a, b) => a.zIndex - b.zIndex);
  let zIndex = 0;
  for (const [_i, tile] of sortedTiles.entries()) {
    tile.zIndex = zIndex;
    zIndex++;
  }

  return zIndex;
}
