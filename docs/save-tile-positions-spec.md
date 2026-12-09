# Save Tile Positions — Spec

Save the table to the browser's `localStorage` so that reloading the page brings back where every tile was. Each tile's position, face, stacking order and orientation is saved, along with the wall break, so Deal still works after a reload.

The work happens in two passes. **Pass A** wires `localStorage` by hand, as a learning exercise. **Pass B** replaces the hand-written storage code with VueUse's `useLocalStorage`, which is the version the app keeps. Both passes share the same pure functions for serialising and checking the data, so Pass B only changes how the data gets in and out of storage.

Implementation is test-first and Socratic, like the other specs: this spec gives behaviour, function **signatures** and **test cases**, but no implementations. All names are suggestions you can change.

> **Status: draft.** Decisions marked **(decided)** come from the project owner. Decisions marked **(open)** still need a call.

---

## Scope

**In scope**

- Saving each tile's `x`, `y`, `isFaceUp`, `zIndex` and `orientation`.
- Saving the wall break (`brk`) and the table origin (`tableOriginX`).
- Restoring all of that on page load, with a fallback to the Order Tiles layout when the saved data is missing or invalid.
- Pass A (hand-written `localStorage`), then Pass B (`useLocalStorage`).

**Out of scope (future)**

- Resuming an animation that was interrupted by a reload (decision 4).
- Re-centring or clamping tiles when the window size has changed since the save (decision 5).
- Saving the selection, the dice message (`diceResult`) or the marquee.
- Syncing between tabs, undo history, and saving more than one table.

---

## Background

- **Web Storage API:** `localStorage` stores **strings** only, per origin, and survives reloads. `setItem` can throw (for example, when storage is full or the browser blocks it). [MDN: Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API), [MDN: `Storage.setItem`](https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem) (see "Exceptions").
- **JSON:** `JSON.stringify` / `JSON.parse` turn the state into a string and back. `JSON.parse` throws on malformed input. Its result is typed `any`, so TypeScript does not check it at all, and that's why `parseSaved` has to check the data by hand. [MDN: `JSON.parse`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
- **`useLocalStorage`:** returns a ref backed by a `localStorage` key. Reading the key happens once at setup, and assigning to the ref writes it back. It takes a `serializer` option (`{ read, write }`) for custom parsing. [VueUse: useLocalStorage](https://vueuse.org/core/useLocalStorage/) / [useStorage](https://vueuse.org/core/useStorage/). Check these docs for the exact defaults of `deep`, `mergeDefaults` and `listenToStorageChanges` before Pass B. This spec doesn't depend on any of them being a particular value, but you should know what they do.
- **Vitest runs in `environment: "node"`** (`vitest.config.ts`), and Node has no `localStorage`. That's why the logic goes in pure functions that take and return strings or plain objects: the tests don't need a browser or a mocked storage.

---

## Design decisions

1. **(decided) Saved fields per tile:** `id`, `x`, `y`, `isFaceUp`, `zIndex`, `orientation`. `src` and `name` stay out of storage. They come from `Tiles` in `data/tiles.ts`, and a stored copy could go out of date if the tile art changes.
2. **(decided) `brk` and `tableOriginX` are saved.** `dealHands` throws without `brk`, and both `liveWallTiles` and `moveTileToHand` need the `tableOriginX` the wall was built with (`deal-hands-spec.md` → decision 11). After a reload, `tableOriginX` would otherwise be `0`.
3. **(decided) No deep watcher.** The app saves at specific points, never on every reactive change. A deep watch on 136 tiles would run on every drag `mousemove`.
4. **(decided) Reloading during an animation is accepted.** If someone reloads in the middle of a build or deal, they get whatever was last saved. Since nothing saves during an animation (decision 6), that is the table as it was before the animation started.
5. **(decided) A different window width is accepted.** Positions are absolute board pixels. If the window is narrower after a reload, some tiles may sit past the right edge. `.board` has no `overflow` rule, so the page should scroll horizontally to reach them. Verify this manually (Phase 4).
6. **(open) When to save.** The owner's starting point is "on drag end only". But `isFaceUp` and `orientation` don't change on a drag, and neither do the results of Build, Deal, Shuffle or Order, so saving only on drag end would lose those changes after a reload. The proposal is to save once **at the end of each user action**:

   | Action        | Where it ends                                           |
   | ------------- | ------------------------------------------------------- |
   | Drag (single or group) | `handleOnEnd`                                  |
   | Flip          | `handleClick` → after `flipTile`                        |
   | Rotate        | `handleContextMenu` → after `rotateTile`                |
   | Shuffle       | end of `shuffleTiles`                                   |
   | Order         | end of `orderTiles`                                     |
   | Build         | after `buildWall()` **resolves** (it's `async`)         |
   | Deal          | after `dealHands()` **resolves** (it's `async`)         |

   - `onBuild` and `onDealHands` don't `await` today. Saving right after calling them would save the table before the animation starts.
   - _Alternative:_ a debounced deep watcher (e.g. VueUse `watchDebounced`) needs no list of save points, so a new action can't forget to save. It does go against decision 3, and the list above is short.
7. **(open) `frontMostTile` after a restore.** It starts at `136`. Saved `zIndex` values can be far higher, so the next tile you pick up could end up behind others. Options: compute it on restore as `max(zIndex) + 1`, or save it. _Leaning:_ compute it, because a computed value can't disagree with the tiles it comes from.
8. **(open) `wallBuilt` and `handsDealt` after a restore.** Both reset to `false`, so Deal Hands stays disabled even with `brk` restored, and the hand zones are hidden. Options:
   - Save both flags.
   - Compute `wallBuilt` as `brk !== null`. This only works if Shuffle and Order also set `brk` back to `null`; today they only clear `wallBuilt`. `handsDealt` can't be computed from saved data, so it would still need saving.
9. **(open) How much to reset when the data is invalid.** The decided fallback is the Order Tiles layout. The question is whether partly valid data (say, 135 good tiles and one bad one) restores the good parts or rejects everything. _Leaning:_ reject everything. A half-restored table could have tiles stacked on each other or `brk` pointing at a wall that isn't there, which is worse than starting fresh.
10. **(open) Where the code lives.**
    - Serialising, parsing and checking go in pure functions in `src/utils/persistence.ts` (both passes use them, and Vitest can test them in Node).
    - The code that touches `localStorage` and wires save points could be a `useTilePersistence` composable (like `useWall` and `useSelection`), or it could live directly in `App.vue`. _Trade-off:_ a composable keeps `App.vue` smaller and is where Pass B's `useLocalStorage` would naturally sit. Inline code is less indirection for what's about two functions in Pass A.
11. **(open) How `brk` and `tableOriginX` get in and out of `useWall`.** `brk` is internal to `useWall` today (not returned). Persistence needs to read both and set them on restore. Options: return the refs from `useWall`, or add `snapshot()` / `restore(saved)` functions to `useWall`'s return value. _Trade-off:_ returning raw refs lets any caller change them. Dedicated functions keep `useWall` in charge of its own state, at the cost of two more functions.
12. **(decided, assumed) A `version` field in the saved data.** Any change to the saved shape bumps it, and `parseSaved` rejects any version it doesn't know, so old data falls back to the Order layout and never gets read as the new shape. Removing `rotationY` (commit `9b3b2c7`) is the kind of change this is for. It landed before anything was ever saved, so it starts at version 1.

---

## Saved data shape

```ts
// src/utils/persistence.ts
export const STORAGE_KEY = "mahjong:table";
export const SAVE_VERSION = 1;

export type SavedTile = Pick<Tile, "id" | "x" | "y" | "isFaceUp" | "zIndex" | "orientation">;

export type SavedTable = {
  version: typeof SAVE_VERSION;
  brk: Break | null;
  tableOriginX: number;
  tiles: SavedTile[];
  // + wallBuilt / handsDealt if decision 8 goes that way
};
```

---

## Behaviour

### On load

1. Read the key. If it's missing, use the Order Tiles layout (the current initial `tiles` value).
2. Parse and check it (`parseSaved`). If anything fails, use the Order Tiles layout. **(open, decision 9)** Whether to also remove the bad key.
3. If it passes, apply each saved tile **by `id`** onto the matching tile. Array position isn't reliable, because `shuffle` reorders the `tiles` array in place.
4. Restore `brk` and `tableOriginX` in `useWall`, and set `frontMostTile` and the flags (decisions 7, 8).

### On save

1. Build a `SavedTable` from the current state (`toSaved`).
2. `JSON.stringify` it and write it to the key.
3. If `setItem` throws, keep playing: log it, and don't crash or show an error. Saving is a convenience.

### What `parseSaved` checks

Everything below must hold, or it returns `null`:

- The string is valid JSON, and the parsed value is a plain object (not `null` or an array).
- `version === SAVE_VERSION`.
- `tiles` is an array of length `Tiles.length` (136).
- Every `id` from 0 to 135 appears **exactly once**.
- For each tile: `x`, `y` and `zIndex` are finite numbers (`Number.isFinite`), `isFaceUp` is a boolean, and `orientation` is one of `0 | 90 | 180 | 270`.
- `brk` is `null` or `{ total, seat }` with `total` an integer from 2 to 12 and `seat` one of `SEATS`.
- `tableOriginX` is a finite number.

---

## Phases

Each phase: write the listed tests first (red), then the code (green), then refactor.

### Phase 1 — Pure functions (`src/utils/persistence.ts`)

```ts
toSaved(tiles: Tile[], brk: Break | null, tableOriginX: number): SavedTable
serialize(table: SavedTable): string
parseSaved(raw: string | null): SavedTable | null
applySaved(tiles: Tile[], saved: SavedTile[]): void   // mutates by id
```

Test cases (`src/utils/__tests__/persistence.spec.ts`):

- **Round trip:** `parseSaved(serialize(toSaved(tiles, brk, origin)))` deep-equals `toSaved(...)`, with `brk` set and with `brk: null`.
- **No extra fields:** the result of `toSaved` has no `src` or `name` on any tile.
- **Missing:** `parseSaved(null)` → `null`.
- **Malformed:** `parseSaved("{not json")` → `null` and doesn't throw.
- **Wrong top-level types:** `"null"`, `"[]"`, `"42"` → `null`.
- **Version:** `version: 0` and `version: 2` → `null`.
- **Tile count:** 135 tiles → `null`; 137 → `null`.
- **Ids:** a duplicate id (and so one missing) → `null`.
- **Field types:** one tile with `x: "10"`, then `x: NaN`*, then `isFaceUp: 1`, then `orientation: 45` → `null` for each.
- **`brk`:** `{ total: 13, seat: "East" }` and `{ total: 7, seat: "Up" }` → `null`.
- **Apply by id:** shuffle a fresh `tiles` array, apply a saved table, and every tile has the saved fields for its **id**, whatever its array position. `src` and `name` are unchanged.

\* `JSON.stringify(NaN)` writes `null`, so put this test case in as a raw JSON string with `"x": null`. Worth trying the `NaN` version first to see what happens.

### Phase 2 — Pass A: hand-written `localStorage`

```ts
loadTable(): SavedTable | null            // getItem → parseSaved
saveTable(table: SavedTable): void        // serialize → setItem, catches errors
```

- Wire `loadTable` into startup and `saveTable` into each save point (decision 6).
- Restore `frontMostTile` and the flags (decisions 7, 8).
- These functions touch `localStorage`, so they're checked by hand (Phase 4), not by Vitest.

### Phase 3 — Pass B: switch to `useLocalStorage`

- Replace `loadTable` / `saveTable` with a `useLocalStorage<SavedTable | null>(STORAGE_KEY, null, { serializer: { read: parseSaved, write: serialize } })` ref (check the exact `serializer` signature in the docs).
- Save points assign a **fresh snapshot** to the ref (`saved.value = toSaved(...)`). Don't point the ref at `tiles` itself. That would bring back the deep watcher decision 3 rules out, because the storage ref would be written on every change to a tile.
- Phase 1's functions and tests stay the same. If they had to change, the boundary between "what we store" and "how we store it" was in the wrong place.
- `serialize` has to handle `null` if the ref can be `null`. Decide what writing `null` means: remove the key, or store `"null"`.

### Phase 4 — Manual acceptance (browser)

Run these after Phase 2, then again after Phase 3.

- [ ] Drag a tile, reload: it's where you left it.
- [ ] Flip a tile and rotate another, reload: both kept.
- [ ] Group-drag a selection, reload: every tile in the group kept.
- [ ] Build the wall, reload, then Deal: the deal works and finds the whole live wall.
- [ ] Deal, reload: the hands are where they were. Deal Hands is disabled (if decision 8 saves `handsDealt`).
- [ ] After a reload, pick up a tile in a stack: it comes to the front (decision 7).
- [ ] Shuffle, reload; Order, reload: each layout is kept.
- [ ] Reload during a build: you get the table from before the build, and nothing errors.
- [ ] In DevTools → Application → Local Storage, change the value to `garbage`, reload: Order layout, no error in the console.
- [ ] Delete the key, reload: Order layout.
- [ ] Narrow the window below where the wall was built, reload: tiles past the right edge can be reached by scrolling horizontally (decision 5).

---

## Learning checkpoints

- **Phase 1:** `parseSaved` returns `SavedTable | null`, but `JSON.parse` returns `any`. Where in your function does `any` become `SavedTable`, and what makes that safe? Look up TypeScript **type predicates** (`value is T`) in the [TypeScript Handbook: Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates). A schema library like Zod does this for you; why might that be overkill for one shape?
- **Phase 1:** Why apply by `id` and not by index? What shuffles the array, and what would a by-index restore do after a Shuffle → reload?
- **Phase 2:** What happens if a save is triggered while `phase !== "idle"`? Can it happen with the save points in decision 6?
- **Phase 3:** `useLocalStorage` listens for the `storage` event from other tabs by default. With your design, what happens if you have the app open in two tabs and drag in one? Is that a bug for this project?
- **Phase 3:** Compare the diff between Pass A and Pass B. Which lines did `useLocalStorage` actually replace, and was it worth the dependency on its behaviour?
