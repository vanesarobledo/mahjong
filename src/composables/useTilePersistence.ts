import {
  applySaved,
  parseSaved,
  type SavedTable,
  serialize,
  STORAGE_KEY,
} from "@/utils/persistence.ts";
import type { Tile } from "@/types.ts";
import type { Break } from "@/utils/break.ts";
import type { Ref } from "vue";

// Phase 2, Pass A of save-tile-positions-spec.md
// Used for learning purposes & replaced with useLocalStorage from vueuse
export function useTilePersistence(
  tiles: Ref<Tile[]>,
  brk: Ref<Break | null>,
  tableOriginX: Ref<number>,
  handsDealt: Ref<boolean>,
  frontMostTile: Ref<number>,
) {
  function loadTable(): SavedTable | null {
    let rawData = null;
    try {
      rawData = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      console.error("Loading table failed", e);
    }
    return parseSaved(rawData);
  }

  function saveTable(table: SavedTable): void {
    try {
      localStorage.setItem(STORAGE_KEY, serialize(table));
    } catch (e) {
      console.error("Saving tile positions failed", e);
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
