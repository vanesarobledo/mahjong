import {
  applySaved,
  parseSaved,
  type SavedTable,
  serialize,
} from "@/utils/persistence.ts";
import type { Tile } from "@/types.ts";
import type { Break } from "@/utils/break.ts";
import type { Ref } from "vue";

const LOCAL_STORAGE_KEY = "tilePositions";

export function useTilePersistence(
  tiles: Ref<Tile[]>,
  brk: Ref<Break | null>,
  tableOriginX: Ref<number>,
  handsDealt: Ref<boolean>,
  frontMostTile: Ref<number>,
) {
  function loadTable(): SavedTable | null {
    try {
      const rawData = localStorage.getItem(LOCAL_STORAGE_KEY);
      return rawData ? parseSaved(rawData) : null;
    } catch (e) {
      return null;
    }
  }

  function saveTable(table: SavedTable): void {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, serialize(table));
    } catch (e) {
      throw new Error("Saving tile positions failed");
    }
  }

  function restore() {
    const saved = loadTable();

    if (saved) {
      frontMostTile.value = applySaved(tiles.value, saved.tiles);
      brk.value = saved.brk;
      tableOriginX.value = saved.tableOriginX;
      handsDealt.value = saved.handsDealt;
    }
  }

  return {
    restore,
    saveTable,
  };
}
