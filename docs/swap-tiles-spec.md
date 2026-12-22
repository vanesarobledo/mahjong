# Swap Tiles — Spec

A "Swap" button that exchanges two selected tiles in one step. Select any two tiles, press Swap, and each tile takes the other's place on the table: in a hand, in the wall, in the dead wall, or loose on the board.

This is a **cheat helper** (see `mahjong-project-summary.md` → Goal & scope philosophy). It does in one step what a player can already do by dragging. It works on any two tiles, with or without a game in progress, and never checks whether a swap is allowed.

The main use is **changing upcoming draws**: trading a tile in the wall for one the player wants drawn. A swap should be **easy to miss**: it happens at once, with no animation or message, so other players only catch it if they're paying attention.

Implementation is test-first, like `auto-sort-hands-spec.md`: this spec gives behaviour, function **signatures**, and **test cases**, but no implementations. All names are suggestions you can change.

> **Status: approved.** Every design decision has been confirmed by the project owner.

---

## Scope

**In scope**

- `swapTiles`: exchanges the places of two tiles.
- A "Swap" toolbar button, enabled when exactly two tiles are selected.
- Making the swap instant, including the flip and rotation (decision 6).
- Keeping a tile's stacking order when it's shift+clicked (decision 5).

**Out of scope (future)**

- A swap mode (press Swap, then click two tiles), a keyboard shortcut, or drag-onto-a-tile swapping.
- Swapping two groups of tiles.
- Selecting on touch. It arrives with tablet support, and Swap then works on touch with no further changes.
- Undo.

---

## Design decisions

1. **(decided) The player selects two tiles, then presses Swap.** Selection already exists (shift+click or marquee), so the board's click, drag and marquee behaviour stays the same.
   - _Alternative:_ a swap mode, as the project summary first described. It would work on touch today, but every tile gesture would need a second meaning while the mode is on, plus a way to cancel.
2. **(decided) A swap exchanges the place, and everything that belongs to the place.** A place is `x`, `y`, `zIndex`, `orientation` and `isFaceUp`. The tile keeps `id`, `src` and `name`.
   - **Face:** swap a face-up hand tile with a face-down wall tile, and the tile entering the wall ends face-down while the tile entering the hand ends face-up. The table looks undisturbed.
   - **`zIndex`:** `tilesInStack` reads a stack's top tile by highest `zIndex` (summary decision 19), so the incoming tile must take the outgoing tile's depth.
   - _Alternative:_ the face travels with the tile. That's closer to moving tiles by hand, but it leaves a face-up tile in the wall.
   - _Alternative:_ leave the places alone and exchange `id`, `src` and `name`. The result looks the same, but `id` is also the Vue `:key`, the selection key and the save key, so it should stay fixed to its tile object.
3. **(decided) Swap works on any table.** The button is enabled when exactly two tiles are selected and nothing is animating. It doesn't depend on `wallBuilt`.
   - **Placement:** always visible, right next to where the "N selected" chip appears. The chip still comes and goes with the selection. It sits to the left of Swap, so Swap stays put at the toolbar's right edge. _Alternative:_ show it only when two tiles are selected. That's less clutter, but a button appearing is also a hint that a swap is coming.
4. **(decided) The selection clears after the swap.** The next swap can start straight away with two new shift+clicks.
   - _Alternative:_ keep both tiles selected, so pressing Swap again undoes it. That's a free undo, but every new swap would need the old selection cleared first, and a plain click on either tile would flip both.
5. **(decided) Shift+clicking a tile doesn't bring it to the front.** Today `handlePick` raises a tile on pointerdown, before the click selects it.
   - **Why it matters here:** a stack's bottom tile shows a `STACK_OFFSET` (8px) edge. Shift+click that edge and the bottom tile rises above the top one. The swapped-in tile then inherits the raised `zIndex`, reads as the top of the stack, and is drawn first. The player aimed at the second draw and changed the first.
   - **Direction:** pass the pointer event through the `pick` emit, and skip `bringToFront` and `restackTiles` when `shiftKey` is held.
   - **Cost:** a tile dragged with shift held stays at its current depth, so it can pass under other tiles.
   - _Alternative:_ accept it. Swapping a stack's top tile is unaffected, because a raised top tile is still the top.
   - _Alternative:_ raise a tile on its first `move`, so clicks never raise and all drags do. It's a cleaner rule, but it also changes plain clicks.
6. **(decided) The swap is instant.** Both tiles change in a single paint, with no slide, no new `phase`, and no status message.
   - **Position** is already instant: the `left`/`top` transition only applies while the board has `is-animating`.
   - **Flip and rotation aren't.** `.tile-3d` always has `transition: transform 0.4s`, so a face-up ↔ face-down swap would visibly turn both tiles over. The two swapped tiles need that transition switched off for the update that swaps them.
   - **Direction:** keep the ids of the tiles being swapped in a `swappingIds` ref. `MahjongTile` gets a class from it that sets `transition: none` on `.tile-3d`. Clear the ids only after the browser has applied the new styles, or the transition runs anyway.
   - _Alternative:_ remount both tiles by changing their `:key`. New elements have nothing to transition from, but it needs an extra per-tile counter, and summary decision 5 chose against forced remounts.
   - _Alternative (first draft):_ a 200ms slide in a `'swapping'` phase. It shows everyone what went where, which defeats the purpose.
7. **(decided) `swapSelected` gets its own file, `composables/useSwap.ts`.** The exchange itself, `swapTiles`, stays a pure function in `tileActions.ts`.
   - A composable fits because it holds state as well as a function: `swappingIds` and when to clear it. Vue describes composables as encapsulating _stateful_ logic ([Vue: Composables](https://vuejs.org/guide/reusability/composables.html)).
   - _Alternative:_ a plain `onSwapTiles` handler in `App.vue`. That would be enough if `swappingIds` weren't needed.
8. **(decided) The table is saved after a swap**, with `saveTiles()` in an `onSwapTiles` handler in `App.vue`, like `onSortHands`.

---

## Behaviour

### The swap

1. Read the two selected tiles, looked up by `id`. The order they were selected in makes no difference.
2. Mark both as swapping (decision 6).
3. Exchange their places (decision 2) and clear the selection, in the same update.
4. Save the table.
5. Once the new styles have been applied, unmark both tiles, so later flips and rotations animate as usual.

### Final state

- Each tile sits exactly where the other was, with the other's depth, orientation and face.
- The other 134 tiles, `frontMostTile`, `brk` and `handsDealt` are unchanged.
- The selection is empty.

### Cases to know about

- **Both tiles in one stack:** a marquee over a single stack selects its top and bottom tiles, since it includes hidden tiles. Swap exchanges their draw order.
- **Dora indicator:** the incoming tile ends face-up and becomes the new indicator.
- **Two tiles in one hand:** they trade slots.

---

## Phases

Each phase: write the listed tests first (red), then the code (green), then refactor.

### Phase 1 — Exchange two tiles (`src/utils/tileActions.ts`)

```ts
swapTiles(a: Tile, b: Tile): void   // mutates both, like flipTile and rotateTile
```

Test cases, in a new `tileActions.spec.ts`. Give the two tiles different values for **every** place field, so a field that was missed or overwritten shows up.

- **Place exchanged:** each tile has the other's original `x`, `y`, `zIndex`, `orientation` and `isFaceUp`. _Compare against copies taken before the swap. This catches an assignment that overwrites `a` before `b` has read it._
- **Identity kept:** `id`, `src` and `name` are unchanged on both tiles.
- **Swapping twice** restores both tiles.

With the `builtWall` and `dealtHandFixture` fixtures, checked through the occupancy lookups:

- **Hand ↔ live wall:** after swapping a hand tile with the tile at draw index `n`, `liveWallTiles` returns the hand tile at index `n`, and `tilesInHand` returns the wall tile at the hand tile's old index. _Use a top-layer tile for one case and a bottom-layer tile for another._
- **Same stack:** after swapping a stack's two tiles, `tilesInStack` returns them in reverse order.

### Phase 2 — Shift+click keeps stacking order (`TileDraggable.vue`, `MahjongTile.vue`, `App.vue`)

Apply decision 5. `useDraggable`'s `onStart` receives the pointer event as its second argument ([VueUse: useDraggable](https://vueuse.org/core/useDraggable/)).

Manual acceptance:

- [ ] Shift+click the exposed edge of a stack's bottom tile: it's selected and stays under the top tile.
- [ ] Plain click and plain drag still bring a tile to the front.
- [ ] Dragging a multi-tile selection without shift still brings the whole group to the front, in its existing order.

### Phase 3 — `useSwap`, button, instant update (`useSwap.ts`, `MahjongTile.vue`, `App.vue`)

```ts
useSwap(
  tiles: Ref<Tile[]>,
  selection: ReturnType<typeof useSelection>,
): {
  swappingIds: Ref<Set<number>>;
  swapSelected(): void;   // no-op unless exactly two tiles are selected
}
```

- Add `useSwap`, and wire it up in `App.vue` with `onSwapTiles` and the button.
- Add the swapping class to `MahjongTile`.

Manual acceptance:

- [ ] Selecting and deselecting tiles makes the "N selected" chip appear and disappear without moving the Swap button (on a wide screen).
- [ ] Swap is disabled with 0, 1 or 3 tiles selected and during any animation, and enabled with exactly 2.
- [ ] Build and deal, then swap an East tile with a live wall tile: both change at once, with no slide, flip or spin. The wall tile ends face-up in East's hand, and the East tile ends face-down in the wall.
- [ ] Swap an East tile with a South tile: each faces its new owner at once, without spinning.
- [ ] Straight after a swap, flip and rotate one of the swapped tiles: both still animate.
- [ ] Build, swap the first tile to be drawn with a loose tile you recognise, then deal: East receives the recognised tile.
- [ ] Swap the bottom tile of a live stack (shift+click its edge): the incoming tile sits under the top tile.
- [ ] Swap the dora indicator with a hand tile: the hand tile is now the face-up indicator.
- [ ] Marquee one stack, then Swap: its two tiles trade places.
- [ ] After a swap the selection is empty, and a plain click flips one tile.
- [ ] Swap works on a fresh page, after Order, and after Shuffle, with no wall built.
- [ ] Reload after a swap: the swapped table comes back.

### Phase 4 — Update `mahjong-project-summary.md`

- Near-term item 5: describe select-two-then-Swap and mark it implemented.
- Decision 19: the requirement on swap is met, and `isFaceUp` is exchanged too.
- Decision 3: shift+click no longer brings a tile to the front.
- Known open items: remove swap mode.

---

## Learning checkpoints

- **Phase 1:** what goes wrong with `a.x = b.x; b.x = a.x`? Compare a temporary variable, destructuring, and copying a whole "place" object. Which one makes it hardest to forget a field if `Tile` gains another? ([MDN: Destructuring, swapping variables](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Destructuring#swapping_variables))
- **Phase 1:** `SavedTile` in `persistence.ts` already picks `id` plus these five fields. Should the two share a type, or do they only happen to match today?
- **Phase 2:** why does the raise happen before the selection? List the events a shift+click fires, in order. Summary decision 10 describes an earlier bug with the same cause.
- **Phase 3:** if `swappingIds` is set and then cleared in the same tick, what does the browser see? What about clearing it after `await nextTick()`? Vue updating the DOM and the browser computing styles are separate steps ([Vue: nextTick](https://vuejs.org/api/general.html#nexttick), [CSS Transitions: Starting of transitions](https://www.w3.org/TR/css-transitions-1/#starting)).
