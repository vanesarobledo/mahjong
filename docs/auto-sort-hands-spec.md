# Auto-sort Hands — Spec

A "Sort Hands" button that sorts every hand zone into tile order, in place. Like the deal, it reads each hand **by tile position**, so it sorts whatever tiles are sitting in a zone, including tiles a player put there by hand.

This is a **convenience helper** (see `mahjong-project-summary.md` → Goal & scope philosophy). It never validates or blocks play. Players can still rearrange their hands by hand afterwards, and pressing the button again re-sorts.

Implementation is test-first and Socratic, like `deal-hands-spec.md`: this spec gives behaviour, function **signatures**, and **test cases**, but no implementations. All names are suggestions you can change.

> **Status: approved.** Every design decision has been confirmed by the project owner. Constants are starting values to tune by feel.

---

## Scope

**In scope**

- `tilesInHand`: a position-based "which tiles are in this seat's hand zone" lookup, alongside `tilesInStack`. This is the first step toward seat ownership from position.
- Tile order: sort by `id`, with the dragon ids reordered to dora-indicator order.
- A "Sort Hands" toolbar button that sorts all four hands at once, staggered by hand index, with a reduced-motion fallback.

**Out of scope (future)**

- Sorting while dealing (a toggle, or the deal placing tiles pre-sorted).
- Choosing where sorted tiles go: snap-to-grid, keeping gaps, packing a 14-tile hand without the drawn-tile gap.
- Per-seat sort buttons, or sorting only the selection's hands.
- Bumping `SAVE_VERSION` for the dragon reorder (decision 6).

---

## Rules being modelled

**Tile order** is the conventional hand-sorting order: manzu 1–9, pinzu 1–9, souzu 1–9, then winds, then dragons. The honours follow **dora-indicator order**:

- Winds: Ton (East) → Nan (South) → Shaa (West) → Pei (North).
- Dragons: Haku (white) → Hatsu (green) → Chun (red).

Sources: [riichi.wiki — Dora](https://riichi.wiki/Dora) (indicator order: winds E → S → W → N → E, dragons white → green → red → white). <!-- TODO: add the page reference in Christopher Yee, _Setup & Gameplay Reference_, if it covers indicator order. -->

There's no rule about where a red five goes among its plain fives. Here it sorts after them, because its `id` is the last of the four.

---

## Design decisions

1. **(decided) A tile is in a seat's hand when its centre is inside `handZoneRect(seat)` plus the table x-offset.** That's the same rect `HandZone.vue` draws, so "in the hand" is what the player sees. Orientation and face don't matter.
   - _Alternative:_ within `STACK_TOLERANCE` of one of the seat's 14 hand slots, the way `tilesInStack` works. That's too strict for hands: tiles dragged in by hand rarely sit on a slot.
   - The four zones never intersect (covered by the Phase 1 tests in `deal-hands-spec.md`), so a tile is in at most one hand.
2. **(decided) Sort whatever's there, up to 14 tiles per seat.** Of the tiles in a zone, the first `HAND_SLOTS` (14), taken along the hand axis from the owner's left, are sorted. Any extra tiles stay where they are, and **sorted tiles may land on top of them**. That overlap is accepted behaviour.
   - `tilesInHand` itself is **uncapped**: it returns every tile in the zone, in axis order. The cap happens in `sortHands`. This keeps `tilesInHand` reusable for seat ownership later, where "every tile in the zone" is the right answer.
   - _Alternative:_ skip a seat with more than 14 tiles. That amounts to refusing to act on the table as it is, which is validation.
3. **(decided) Sorted tiles re-slot into `handSlotPosition(seat, 0..n-1)`.** A 13-tile hand fills slots 0–12. A 14-tile hand fills 0–13, so its highest tile lands in the drawn-tile slot after `DRAWN_TILE_GAP`. East's draw is sorted in along with the rest.
   - _Alternative:_ permute the positions the tiles already occupy. That keeps a player's gaps, but leaves a hand that was dropped in loosely still loose.
4. **(decided, revised) Each sorted tile takes the seat's orientation and is turned face-up.** A slot implies an orientation, and a sideways tile in a slot would overlap its neighbours. Face-up matches the deal, which deals every hand face-up.
   - _Alternative (original decision):_ keep each tile's face, so a tile a player turned face-down stays face-down.
5. **(decided) Sorted tiles go through `bringToFront` in sort order. Selection is left alone.** This matches the deal and `restackTiles`.
6. **(decided) Order comes from `id`, and the dragons are reordered in `tiles.ts`.** Swap the dragon entries so ids 124–127 are Haku, 128–131 Hatsu, and 132–135 Chun. Every honour then sorts in dora-indicator order, with no rank lookup.
   - **Known consequence:** saves key tiles on `id`, and `src`/`name` come from `tiles.ts` on load. A table saved before this change reloads with its dragons' identities swapped. This is accepted. `SAVE_VERSION` stays at 1.
   - _Alternative:_ leave `tiles.ts` alone and sort through a `tileRank(name)` lookup table. That avoids the save issue, but adds a table to keep in sync with the tile data.
7. **(decided) The button sorts all four hands at once.** It's in the toolbar next to Deal Hands, labelled "Sort Hands", and enabled when `wallBuilt && !isAnimating`. It stays enabled after sorting, so a player can rearrange and sort again.
   - Sorting is available whenever the hand zones are visible, which is once the wall is built. It isn't tied to the standard deal: players who deal their hands by hand can sort them too, and can sort part-way through dealing. That lets players cheat while dealing, which is accepted: it's a convenience helper, and it doesn't validate play.
   - _Alternative:_ enable it only after Deal Hands (`handsDealt`). That would leave hands dealt by hand without the helper.
8. **(decided) Sorting is a new `'sorting'` phase, staggered by hand index across all four hands.** At each hand index, the tile for that index in every seat starts sliding together, then the sort waits `SORT_STAGGER_MS` before the next index. Each slide lasts `SORT_MS`, and the sort waits `SORT_MS` once after the last index so the last tiles land before the phase ends. A full sort takes about `HAND_SLOTS × SORT_STAGGER_MS + SORT_MS`. The phase reuses the `building` board class, which disables the buttons and pointer events through `isAnimating`. There's no toolbar message.
   - _Alternative tried:_ waiting `SORT_MS` after each tile, seat by seat. Tiles slid one at a time, hand by hand (about 53 × `SORT_MS`), which took too long.
   - _Alternative:_ every tile slides at once, with no stagger. It's simpler, but it loses the per-tile stagger the owner wants.
   - _Alternative:_ a CSS `transition-delay` per tile, the way the build staggers. The template doesn't know each tile's target hand index, so that would need extra per-tile state.
   - _Alternative tried:_ no wait at all. `phase` goes to `'sorting'` and back to `'idle'` before Vue renders, so the `building` class (and its transition) never applies and the tiles pop into place.
9. **(decided) The pure/effectful split mirrors the deal.** `tilesInHand` and `sortPlan` are pure and table-tested. `sortHands()` in `useWall` applies them. It can reuse `moveTileToHand(tile, { seat, handIndex })` and `wait`.
   - _Alternative:_ a single `sortHand(tiles, seat)` that returns new positions. That's one function to test, but it mixes slot geometry into the ordering tests.
10. **The table is saved after a sort.** Saving is an explicit `saveTiles()` call, so `onSortHands` in `App.vue` calls it after `await sortHands()`, the same way `onDealHands` does.

---

## Constants (all tunable)

| Name              | File        | Starting value | Meaning                            |
| ----------------- | ----------- | -------------- | ---------------------------------- |
| `SORT_MS`         | `timing.ts` | 200            | Slide duration of each sorted tile |
| `SORT_STAGGER_MS` | `timing.ts` | 30             | Delay between hand indices         |

---

## Behaviour

### The Sort Hands button

- In the toolbar, after Deal Hands. Enabled per decision 7.

### The sort

**Read** every seat first, East → South → West → North, before any tile moves:

1. `tilesInHand(tiles, seat, tableOriginX)` gives the tiles in the zone, in order from the owner's left.
2. Keep the first `HAND_SLOTS` (decision 2).
3. `sortPlan(kept)` gives each kept tile its hand index, in `id` order.

**Move** with hand index on the outside and seat on the inside. For each hand index 0 → `HAND_SLOTS − 1`:

4. For each seat with a plan step at this index, move that tile to `handSlotPosition(seat, handIndex)` (plus the x-offset), set its orientation, turn it face-up, and `bringToFront` it. A seat whose hand is shorter is skipped.
5. Wait `SORT_STAGGER_MS`.

Then wait `SORT_MS` once and return to `idle`.

An empty zone is a no-op for that seat.

### Transition mechanics

- `slideMS` returns `SORT_MS` while `phase === 'sorting'`. The stagger only changes when each slide starts, so it needs no CSS.
- **`prefers-reduced-motion: reduce`:** `wait` already resolves immediately, so tiles jump to their sorted slots.
- The `wait` timers go into `pendingTimers`, the same as the deal's.

### Final state after a sort

- Each hand's first (up to) 14 tiles sit in slots 0..n-1 in `id` order, with the seat's orientation, face-up.
- Extra tiles, wall tiles, and tiles outside every zone haven't moved.
- `handsDealt` is unchanged. Selection is unchanged.

---

## Phases

Each phase: write the listed tests first (red), then the code (green), then refactor.

### Phase 1 — Tile order (`src/data/tiles.ts`) ✅ done (by AI, mechanical data edit)

Reorder the dragon entries (decision 6). No tests here: Phase 3's "Honours and red fives" case covers the order through `sortPlan`.

### Phase 2 — Hand lookup (`src/utils/occupancy.ts`) ✅ done

```ts
tilesInHand(tiles: Tile[], seat: Seat, xOffset: number): Tile[]   // every tile whose centre is in the zone, owner's left first
```

Test cases. Build a fixture of dealt hands with `handSlotPosition` + `xOffset` (30, as in the occupancy specs), with the input array shuffled so the input order can't leak into the output.

- **Dealt hands:** East returns 14 tiles, and South, West and North 13 each.
- **Axis order, per seat:** the result follows hand index 0 → 13 for every seat: East by centre x ascending, South by y descending, West by x descending, North by y ascending. _One case per seat. A single "sort by x" passes for East but fails the others._
- **Zone edge:** a tile whose centre is 1px inside the zone edge is included, and 1px outside is excluded. Test one near edge and one far edge. _Tests the centre, not the footprint: a tile overlapping the zone with its centre outside is excluded._
- **Other tiles excluded:** wall tiles, the dead wall, and another seat's hand never appear.
- **Orientation and face ignored:** a tile turned sideways or face-down in the zone is still found.
- **Loose placement:** a tile in the zone but between two slots is found, in the right axis position.
- **Uncapped:** 16 tiles in East's zone returns all 16.
- **Empty zone:** returns `[]`.
- **x-offset applied:** the same hands with `xOffset` 0 aren't found at offset 30. _Catches a lookup that skipped the offset._

### Phase 3 — Sort plan (`src/utils/hand.ts`) ✅ done

```ts
sortPlan(handTiles: Tile[]): Array<{ id: number; handIndex: number }>   // id order, handIndex 0..n-1
```

Test cases:

- **Id order:** a shuffled hand returns ids ascending, with hand indices 0..n-1.
- **14 tiles:** the highest id gets hand index 13.
- **Honours and red fives:** a hand built from `Tiles` (not hand-made ids) with Chun, Hatsu, Haku, Ton and the three plain Man5s plus `Man5-Dora` returns Man5 ×3, Man5-Dora, Ton, Haku, Hatsu, Chun. _Pins the Phase 1 order through the function that uses it._
- **Empty:** returns `[]`.
- **Pure:** the input array's order is unchanged afterwards.

### Phase 4 — `sortHands()` in `useWall`, button, staggered sort 🔧 cap and stagger in progress

- Add `'sorting'` to `Phase`, and `SORT_MS` and `SORT_STAGGER_MS` to `timing.ts`; add the `slideMS` branch.
- Add `sortHands()` (with decision 2's cap, reading every seat before moving any tile), and `onSortHands` in `App.vue` (calls `saveTiles()`).
- Wire the button.

Manual acceptance (browser):

- [x] Deal, then Sort: all four hands are in id order, honours in E S W N, Haku Hatsu Chun order, with East's 14th tile in the drawn slot.
- [x] Sort is disabled before the wall is built, during build/deal/sort, and after Shuffle or Order. It's enabled once the wall is built, before any deal.
- [x] Build the wall, deal some tiles into a zone by hand, then Sort: that zone is sorted.
- [x] Sort, rearrange East by hand, Sort again: East is back in order.
- [x] Drag a tile from the wall into South's zone (South now has 14), then Sort: it's sorted in, and South fills slots 0–13.
- [ ] Put 16 tiles in West's zone and Sort: the first 14 from West's left are sorted, and the other 2 don't move. _Fails: the cap is applied after sorting, so the 14 lowest ids are sorted instead. Make the 2 rightmost tiles the highest ids to see it._
- [ ] Turn a hand tile face-down and another sideways, then Sort: the face-down tile turns face-up, and the sideways tile ends upright for its seat.
- [x] A tile drawn loosely in a zone (not on a slot) is picked up and sorted.
- [ ] Sort: all four hands sort at the same time, each tile starting a little after the one before it in its hand. The whole sort takes well under a second.
- [ ] With reduced motion on, the sorted hands appear at once.
- [x] Reload after sorting: the sorted hands come back.

---

## Learning checkpoints

- **Phase 2:** each seat needs a different sort key (x ascending, y descending, …). Could a per-seat "axis" (a direction vector, like `vector(seat)` in `wall.ts`) turn four comparators into one projection? Is that worth it for four cases?
- **Phase 2:** why is `tilesInHand` uncapped when the sort only uses 14? Think about who else will call it once seat ownership exists.
- **Phase 3:** `sortPlan` is nearly a one-liner. Is it worth being its own tested function, or should it fold into `sortHands`? What would you lose in tests if it folded in? (Compare `dealPlan`, which earned its own tests by being non-trivial.)
  - **Answer (decided):** keep the seam so the ordering stays testable on its own. `sortHands` also runs the animation and moves the tiles, so testing order through it would mean setting up `useWall` and its timers. Phase 4's tests can then focus on movement. If `sortPlan` ever has no caller but its tests, fold it in.
- **Phase 4:** does it matter whether `sortHands` reads all four hands before moving any tile, or reads and moves seat by seat? Reason it out from two facts: every hand slot lies inside its own zone, and the zones never intersect. The deal reads the wall once up front (its Phase 6 checkpoint). Is the reason the same here?
- **Phase 4:** `Array.prototype.sort` sorts in place and, without a comparator, compares as strings. What does `[2, 10, 1].sort()` return? ([MDN: Array.prototype.sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort)) `toSorted` returns a new array instead ([MDN: Array.prototype.toSorted](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted)). Check that your `tsconfig` `lib` target includes ES2023 before reaching for it.
