import { onScopeDispose, ref, type Ref, type ShallowRef } from "vue";
import type { Tile } from "@/types.ts";
import { shuffle } from "@/utils/shuffle.ts";
import { type Break, computeBreak, doraIndicatorSlot } from "@/utils/break.ts";
import {
  assignTiles,
  getTableOriginX,
  type Orientation,
  sameSlot,
  type Seat,
  type Slot,
  slotPosition,
} from "@/utils/wall.ts";
import type { useSelection } from "@/composables/useSelection.ts";
import { bringToFront } from "@/utils/tileActions.ts";
import {
  BREAK_MS,
  BUILD_SLIDE_MS,
  BUILD_STAGGER_MS,
  DEAL_STAGGER_MS,
  DEAL_STEP_MS,
  DICE_REVEAL_MS,
  SORT_MS,
  SORT_STAGGER_MS,
} from "@/constants/timing.ts";
import type { Point } from "@/utils/geometry.ts";
import { liveWallTiles, tilesInHand } from "@/utils/occupancy.ts";
import { dealPlan, type DealTarget } from "@/utils/deal.ts";
import { handSlotPosition, sortPlan } from "@/utils/hand.ts";
import { HAND_SLOTS, SEATS, TOTAL_TILES } from "@/constants/rules.ts";

export type Phase =
  "idle" | "building" | "dealing" | "sorting" | "rolling" | "breaking";
export type DiceResult = {
  die1: number;
  die2: number;
  total: number;
  wall: Seat | "";
};

export const useWall = (
  boardRef: Readonly<ShallowRef<HTMLDivElement | null, HTMLDivElement | null>>,
  tiles: Ref<Tile[]>,
  frontMostTile: Ref<number>,
  selection: ReturnType<typeof useSelection>,
) => {
  const diceResult: Ref<DiceResult> = ref(emptyDiceResult());
  const phase: Ref<Phase> = ref("idle");
  const pendingTimers = new Set<ReturnType<typeof setTimeout>>();
  const brk: Ref<Break | null> = ref(null);
  const tableOriginX: Ref<number> = ref(0);

  onScopeDispose(() => {
    pendingTimers.forEach((id) => {
      clearTimeout(id);
    });
  });

  function wait(ms: number): Promise<void> {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const id = setTimeout(() => {
        pendingTimers.delete(id);
        resolve();
      }, ms);

      pendingTimers.add(id);
    });
  }

  function emptyDiceResult(): DiceResult {
    return {
      die1: 0,
      die2: 0,
      total: 0,
      wall: "",
    };
  }

  function rollD6(): number {
    return Math.ceil(Math.random() * 6);
  }

  function assignDiceResult(die1: number, die2: number) {
    if (!brk.value) {
      return;
    }

    diceResult.value.die1 = die1;
    diceResult.value.die2 = die2;
    diceResult.value.total = diceResult.value.die1 + diceResult.value.die2;
    diceResult.value.wall = brk.value.seat;
  }

  function resetTiles(slots: Map<number, Slot>) {
    frontMostTile.value = 0;

    for (const layer of ["bottom", "top"] as const) {
      tiles.value.forEach((tile) => {
        const slot = slots.get(tile.id);
        if (!slot) throw new Error("Need all 136 tiles");

        tile.isFaceUp = false;

        if (slot.layer === layer) {
          bringToFront(tile, frontMostTile);
        }
      });
    }
  }

  function placeTiles(slots: Map<number, Slot>, brk?: Break) {
    tiles.value.forEach((tile) => {
      const slot = slots.get(tile.id);
      if (!slot) throw new Error("Need all 136 tiles");

      const position = wallSlotOnBoard(slot, brk);

      tile.orientation = position.orientation;
      tile.x = position.x;
      tile.y = position.y;
    });
  }

  function shuffleTilesToSlots() {
    shuffle(tiles.value);
    const slots = assignTiles(tiles.value.map((t) => t.id));
    selection.reset();
    return slots;
  }

  function wallSlotOnBoard(
    slot: Slot,
    brk?: Break,
  ): Point & { orientation: Orientation } {
    const slotPos = slotPosition(slot, brk);
    return { ...slotPos, x: slotPos.x + tableOriginX.value };
  }

  function breakWall(slots: Map<number, Slot>) {
    if (!brk.value) {
      return;
    }

    phase.value = "breaking";
    placeTiles(slots, brk.value);
  }

  function flipDora(slots: Map<number, Slot>) {
    if (!brk.value) {
      return;
    }

    const doraSlot = doraIndicatorSlot(brk.value);
    const dora = tiles.value.find((tile) => {
      const slot = slots.get(tile.id);
      if (!slot) throw new Error("Need all 136 tiles");
      return sameSlot(slot, doraSlot);
    });

    if (!dora) throw new Error("No tile in Dora slot");

    flipFaceUp(dora);
  }

  async function buildWall() {
    if (phase.value !== "idle") {
      return;
    }

    if (!boardRef.value) {
      throw new Error("Board must be mounted");
    }

    // Beat 1: Build
    phase.value = "building";
    diceResult.value = emptyDiceResult();
    const slots = shuffleTilesToSlots();
    tableOriginX.value = getTableOriginX(boardRef.value.clientWidth);
    resetTiles(slots);
    placeTiles(slots);

    await wait(BUILD_SLIDE_MS + (TOTAL_TILES - 1) * BUILD_STAGGER_MS);

    // Beat 2: Roll the dice
    phase.value = "rolling";

    const die1 = rollD6();
    const die2 = rollD6();

    brk.value = computeBreak(die1, die2);

    assignDiceResult(die1, die2);

    await wait(DICE_REVEAL_MS);

    // Beat 3: Break
    breakWall(slots);

    await wait(BREAK_MS);

    // Dora flip
    flipDora(slots);

    phase.value = "idle";
  }

  function moveTileToHand(tile: Tile, deal: DealTarget) {
    const position = handSlotPosition(deal.seat, deal.handIndex);
    tile.x = position.x + tableOriginX.value;
    tile.y = position.y;
    tile.orientation = position.orientation;
    bringToFront(tile, frontMostTile);
  }

  function flipFaceUp(tile: Tile) {
    tile.isFaceUp = true;
  }

  async function dealHands() {
    if (phase.value !== "idle") {
      return;
    }

    if (!boardRef.value) {
      throw new Error("Board must be mounted");
    }

    if (!brk.value) {
      throw new Error("Break value must not be null; build wall first");
    }

    phase.value = "dealing";

    const liveWallOccupancy = liveWallTiles(
      tiles.value,
      brk.value,
      tableOriginX.value,
    );

    // Beat 1: Deal
    const dealtTiles: Tile[] = [];
    let lastSeat: Seat | null = null;
    for (const [i, deal] of dealPlan().entries()) {
      const currentTile = liveWallOccupancy[i];

      // Exit if not enough tiles to deal
      if (currentTile === undefined) {
        break;
      }

      // Per-seat deal
      if (lastSeat !== deal.seat) {
        lastSeat = deal.seat;
        await wait(DEAL_STEP_MS);
      }

      dealtTiles.push(currentTile);
      moveTileToHand(currentTile, deal);

      await wait(DEAL_STAGGER_MS);
    }

    // Beat 2: Reveal
    for (const tile of dealtTiles) {
      flipFaceUp(tile);
    }

    phase.value = "idle";
  }

  async function sortHands() {
    if (phase.value !== "idle") {
      return;
    }

    phase.value = "sorting";

    // Get every hand sort plan
    let hands: Array<{
      seat: Seat;
      handTiles: Tile[];
      plan: Array<{ id: number; handIndex: number }>;
    }> = [];
    for (const seat of SEATS) {
      const handTiles = tilesInHand(
        tiles.value,
        seat,
        tableOriginX.value,
      ).slice(0, HAND_SLOTS);
      hands.push({
        seat,
        handTiles,
        plan: sortPlan(handTiles),
      });
    }

    // Move all hand tiles by hand index at once
    for (let slotIndex = 0; slotIndex < HAND_SLOTS; slotIndex++) {
      for (const [_i, sortPlan] of hands.entries()) {
        const step = sortPlan.plan.find((s) => s.handIndex === slotIndex);
        if (step === undefined) {
          continue;
        }

        const tile = sortPlan.handTiles.find((t) => t.id === step.id);
        if (tile === undefined) {
          continue;
        }

        moveTileToHand(tile, {
          seat: sortPlan.seat,
          handIndex: step.handIndex,
        });

        tile.isFaceUp = true;
      }
      await wait(SORT_STAGGER_MS);
    }

    await wait(SORT_MS);

    phase.value = "idle";
  }

  return {
    diceResult,
    phase,
    brk,
    tableOriginX,
    dealHands,
    buildWall,
    sortHands,
  };
};
