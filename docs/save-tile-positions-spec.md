# Save Tile Positions — Spec

Save the table to the browser's `localStorage` so that reloading the page brings back where every tile was. Each tile's position, face, stacking order and orientation is saved, along with the wall break, so Deal still works after a reload.

The work happens in two passes. **Pass A** wires `localStorage` by hand, as a learning exercise. **Pass B** replaces the hand-written storage code with VueUse's `useLocalStorage`, which is the version the app keeps. Both passes share the same pure functions for serialising and checking the data, so Pass B only changes how the data gets in and out of storage.

Implementation is test-first and Socratic, like the other specs: this spec gives behaviour, function **signatures** and **test cases**, but no implementations. All names are suggestions you can change.

> **Status: approved.** Every design decision has been confirmed by the project owner.
>
> **Progress:** All phases done. Phase 4's checklist passed after Phase 2 and again after Phase 3.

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
6. **(decided) Save once at the end of each user action.** `isFaceUp` and `orientation` don't change on a drag, and neither do the results of Build, Deal, Shuffle or Order, so every action needs its own save point:

   | Action                 | Where it ends                                   |
   | ---------------------- | ----------------------------------------------- |
   | Drag (single or group) | `handleOnEnd`                                   |
   | Flip                   | `handleClick` → after `flipTile`                |
   | Rotate (mouse)         | `handleContextMenu` → after `rotateTile`        |
   | Rotate (touch / pen)   | `handleLongPress` → after `rotateTile`          |
   | Shuffle                | end of `shuffleTiles`                           |
   | Order                  | end of `orderTiles`                             |
   | Build                  | after `buildWall()` **resolves** (it's `async`) |
   | Deal                   | after `dealHands()` **resolves** (it's `async`) |
   - **(decided) `onBuild` and `onDealHands` become `async` and `await` their call**, then save. Without the `await`, the save would run before the animation starts.
   - `handsDealt` is set in `onDealHands`. Setting it before or after the `await` makes no visible difference, because Deal Hands is disabled while `phase !== "idle"` either way.
   - `handleClick` returns early for shift-click (selection toggle) and for the end of a drag. Neither changes a saved field, so only the `flipTile` branch saves. A drag is already saved by `handleOnEnd`.
   - _Alternative:_ a debounced deep watcher (e.g. VueUse `watchDebounced`) needs no list of save points, so a new action can't forget to save. It goes against decision 3, and the list above is short.

7. **(decided) Normalise `zIndex` on restore, and compute `frontMostTile` from it.** Saved `zIndex` values grow with every pick, so after a restore they're reassigned to **0–135** in their saved order (lowest saved → 0, highest → 135), and `frontMostTile` becomes `136`. This matches what Shuffle and Order do (`bug-fixes-spec.md` → item 2). Only the relative order matters: stacking on screen and the deal's "highest `zIndex` is the top tile" (`deal-hands-spec.md` → decision 4) both survive. A computed `frontMostTile` can't disagree with the tiles it comes from, which a saved one could.
8. **(decided) Save `handsDealt`; compute `wallBuilt` from `brk`.** Without them, Deal Hands stays disabled after a reload even with `brk` restored, and the hand zones are hidden.
   - **(decided) Shuffle and Order set `brk` back to `null` and `handsDealt` back to `false`.** A shuffled table has no wall, so a leftover `brk` would describe stacks that aren't there. If `handsDealt` stayed `true`, the save would write `handsDealt: true` with `brk: null`, which `parseSaved` rejects, so the reload would fall back to the Order layout.
   - **(decided) `wallBuilt` becomes `computed(() => brk.value !== null)`** and is no longer saved or set by hand. Once Shuffle and Order clear `brk`, the two always mean the same thing, and a computed value can't get out of sync the way two separate refs could. `onBuild`, `shuffleTiles` and `orderTiles` stop setting `wallBuilt`.
   - _Timing:_ `buildWall` sets `brk` at Beat 2 (rolling), so the zones' `v-show` is `wallBuilt || phase === 'building'`, which shows them from the start of a first build.
   - `handsDealt` can't be computed from saved data, so it's saved. `handsDealt: true` with `brk: null` can't happen (Shuffle and Order clear both), so `parseSaved` rejects it (decision 9).
9. **(decided) Reject partly valid data entirely.** Any failed check sends the whole table to the Order Tiles fallback. A half-restored table could have tiles stacked on each other, or a `brk` pointing at a wall that isn't there, which is worse than starting fresh.
10. **(decided) A `useTilePersistence` composable** handles storage and restore, like `useWall` and `useSelection`. Serialising, parsing and checking stay in pure functions in `src/utils/persistence.ts`, so both passes share them and Vitest can test them in Node.
    - _As built:_ Pass B first put the `useLocalStorage` ref and `restoreTiles` in `App.vue`, leaving `useTilePersistence.ts` unimported as the Pass A reference. A later cleanup (#13) moved them into `useTilePersistence` (returning `restoreTiles` and `saveTiles`), replacing Pass A, as this decision first planned. Pass A stays in the git history (#9).
11. **(decided, leaning) `useWall` returns `brk` and `tableOriginX` as raw refs.** It's the least code, and Shuffle/Order need to clear `brk` from `App.vue` anyway (decision 8).
    - _Risk:_ any caller can now set `brk` to anything, and `useWall` stops being the only thing that changes it. Inside `useWall`, functions like `dealHands` assume `brk` and the tile positions match. The restore path is the only new writer, and it only writes a `brk` that `parseSaved` has checked.
    - _Alternative:_ `snapshot()` / `restore(saved)` / `clearBreak()` functions on `useWall`'s return value. Switch if a third caller starts writing these refs.
12. **(decided) A `version` field in the saved data.** Any change to the saved shape bumps it, and `parseSaved` rejects any version it doesn't know, so old data falls back to the Order layout and never gets read as the new shape. Removing `rotationY` (commit `9b3b2c7`) is the kind of change this is for. It landed before anything was ever saved, so it starts at version 1.

---

## Saved data shape

```ts
// src/utils/persistence.ts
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
```

---

## Behaviour

### On load

1. Read the key. If it's missing, use the Order Tiles layout (the current initial `tiles` value). If reading throws (for example, a `SecurityError` when the browser blocks storage), log it and use the Order Tiles layout too. `restore` runs during setup, so an uncaught error there would stop the app from mounting. [MDN: `Window.localStorage`](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage#exceptions) (see "Exceptions").
2. Parse and check it (`parseSaved`). If anything fails, use the Order Tiles layout (decision 9). The bad key stays in storage until the next save overwrites it.
3. If it passes, apply each saved tile **by `id`** onto the matching tile. Array position isn't reliable, because `shuffle` reorders the `tiles` array in place.
4. Normalise `zIndex` and set `frontMostTile` (decision 7).
5. Restore `brk` and `tableOriginX` through `useWall`'s refs, and set `handsDealt`. `wallBuilt` follows from `brk` (decisions 8, 11).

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
- `handsDealt` is a boolean, and is `false` whenever `brk` is `null`.

---

## Phases

Each phase: write the listed tests first (red), then the code (green), then refactor.

### Phase 1 — Pure functions (`src/utils/persistence.ts`) ✅

```ts
toSaved(tiles: Tile[], brk: Break | null, tableOriginX: number, handsDealt: boolean): SavedTable
serialize(table: SavedTable): string
parseSaved(raw: string | null): SavedTable | null
applySaved(tiles: Tile[], saved: SavedTile[]): number   // mutates by id, normalises zIndex; returns the new frontMostTile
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
- **zIndex normalised:** saved `zIndex` values like `[5, 900, 12, …]` come back as 0–135 in the same relative order, and the return value is `136`.
- **`handsDealt`:** survives `serialize` → `parseSaved`; a non-boolean → `null`; `handsDealt: true` with `brk: null` → `null`.

\* `JSON.stringify(NaN)` writes `null`, so put this test case in as a raw JSON string with `"x": null`. Worth trying the `NaN` version first to see what happens.

Also covered: a valid table parses; `x: 1e400` (Infinity); a non-integer or string `id`; a non-integer `brk.total`; an invalid `tableOriginX`.

### Phase 2 — Pass A: hand-written `localStorage` ✅

```ts
loadTable(): SavedTable | null            // getItem → parseSaved
saveTable(table: SavedTable): void        // serialize → setItem, catches errors
```

- Wire `loadTable` into startup and `saveTable` into each save point (decision 6).
- Make `onBuild` / `onDealHands` `async` and save after the `await` (decision 6).
- Return `brk` from `useWall`; Shuffle and Order set it to `null` and set `handsDealt` to `false` (decisions 8, 11).
- Make `wallBuilt` a `computed` from `brk` (decision 8).
- Restore `frontMostTile` and `handsDealt` (decisions 7, 8).
- These functions touch `localStorage`, so they're checked by hand (Phase 4), not by Vitest.

### Phase 3 — Pass B: switch to `useLocalStorage` ✅

- Replace `loadTable` / `saveTable` with a `useLocalStorage<SavedTable | null>(STORAGE_KEY, null, { serializer: { read: parseSaved, write: serialize } })` ref (check the exact `serializer` signature in the docs).
- Save points assign a **fresh snapshot** to the ref (`saved.value = toSaved(...)`). Don't point the ref at `tiles` itself. That would bring back the deep watcher decision 3 rules out, because the storage ref would be written on every change to a tile.
- Phase 1's functions and tests stay the same. If they had to change, the boundary between "what we store" and "how we store it" was in the wrong place.
- `serialize` has to handle `null` if the ref can be `null`. Decide what writing `null` means: remove the key, or store `"null"`.
- _As built:_ `useStorage` deletes the key when the value is `null` and never calls `write`.

### Phase 4 — Manual acceptance (browser)

Run these after Phase 2, then again after Phase 3.

- [x] Drag a tile, reload: it's where you left it.
- [x] Flip a tile and rotate another, reload: both kept.
- [x] Rotate a tile with a long press (touch, or touch emulation in DevTools), reload: the rotation is kept.
- [x] Group-drag a selection, reload: every tile in the group kept.
- [x] Build the wall, reload, then Deal: the deal works and finds the whole live wall.
- [x] Deal, reload: the hands are where they were, and Deal Hands is disabled.
- [x] Build, Shuffle, reload: Deal Hands is disabled and the hand zones are hidden.
- [x] Build, Deal, Shuffle, reload: the shuffled layout is kept (not the Order layout). Repeat with Order in place of Shuffle.
- [x] After a reload, pick up a tile in a stack: it comes to the front (decision 7).
- [x] Shuffle, reload; Order, reload: each layout is kept.
- [x] Reload during a build: you get the table from before the build, and nothing errors.
- [x] In DevTools → Application → Local Storage, change the value to `garbage`, reload: Order layout, no error in the console.
- [x] Delete the key, reload: Order layout.
- [x] Narrow the window below where the wall was built, reload: tiles past the right edge can be reached by scrolling horizontally (decision 5).

---

## Learning checkpoints

- **Phase 1:** `parseSaved` returns `SavedTable | null`, but `JSON.parse` returns `any`. Where in your function does `any` become `SavedTable`, and what makes that safe? Look up TypeScript **type predicates** (`value is T`) in the [TypeScript Handbook: Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates). A schema library like Zod does this for you; why might that be overkill for one shape?
- **Phase 1:** Why apply by `id` and not by index? What shuffles the array, and what would a by-index restore do after a Shuffle → reload?
- **Phase 2:** What happens if a save is triggered while `phase !== "idle"`? Can it happen with the save points in decision 6?
- **Phase 3:** `useLocalStorage` listens for the `storage` event from other tabs by default. With your design, what happens if you have the app open in two tabs and drag in one? Is that a bug for this project?
- **Phase 3:** Compare the diff between Pass A and Pass B. Which lines did `useLocalStorage` actually replace, and was it worth the dependency on its behaviour?
