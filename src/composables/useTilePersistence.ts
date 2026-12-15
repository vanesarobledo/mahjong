import {
  applySaved,
  parseSaved,
  type SavedTable,
  serialize,
  STORAGE_KEY,
  toSaved,
} from "@/utils/persistence.ts";
import type { Tile } from "@/types.ts";
import type { Break } from "@/utils/break.ts";
import { type Ref } from "vue";
import { useLocalStorage } from "@vueuse/core";

export function useTilePersistence(
  tiles: Ref<Tile[]>,
  brk: Ref<Break | null>,
  tableOriginX: Ref<number>,
  handsDealt: Ref<boolean>,
  frontMostTile: Ref<number>,
) {
  const saved = useLocalStorage<SavedTable | null>(STORAGE_KEY, null, {
    serializer: {
      read: parseSaved,
      write: serialize,
    },
  });
  function restoreTiles() {
    if (saved.value) {
      frontMostTile.value = applySaved(tiles.value, saved.value.tiles);
      brk.value = saved.value.brk;
      tableOriginX.value = saved.value.tableOriginX;
      handsDealt.value = saved.value.handsDealt;
    }
  }
  function saveTiles() {
    saved.value = toSaved(
      tiles.value,
      brk.value,
      tableOriginX.value,
      handsDealt.value,
    );
  }

  return {
    restoreTiles,
    saveTiles,
  };
}
