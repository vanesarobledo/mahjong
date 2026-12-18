<script setup lang="ts">
import { computed, type Ref, ref, useTemplateRef } from "vue";
import { Tiles } from "@/data/tiles";
import TileDraggable from "@/components/TileDraggable.vue";
import type { Tile } from "@/types.ts";
import { hasMoved, type Point } from "@/utils/geometry.ts";
import { BUILD_STAGGER_MS, SLIDE_MS } from "@/constants/timing.ts";
import {
  DRAG_THRESHOLD,
  MIN_BOARD_HEIGHT,
  MIN_BOARD_WIDTH,
  TABLE_SIZE,
  TILE_HEIGHT,
  TILE_PADDING,
  TILE_WIDTH,
  TILES_PER_ROW,
} from "@/constants/layout.ts";
import { bringToFront, flipTile, rotateTile } from "@/utils/tileActions.ts";
import { shuffle } from "@/utils/shuffle.ts";
import { useMarquee } from "@/composables/useMarquee.ts";
import { useSelection } from "@/composables/useSelection.ts";
import { useWall } from "@/composables/useWall.ts";
import HandZone from "@/components/HandZone.vue";
import { SEATS, TOTAL_TILES } from "@/constants/rules.ts";
import { useTilePersistence } from "@/composables/useTilePersistence.ts";
import { useWindowScroll } from "@vueuse/core";

const { y } = useWindowScroll();
const boardRef = useTemplateRef("board");

const tiles = ref(
  Tiles.map((t, index): Tile => {
    const pos = getInitializedPosition(index);
    return {
      ...t,
      isFaceUp: true,
      orientation: 0,
      x: pos.x,
      y: pos.y,
      zIndex: index,
    };
  }),
);

const frontMostTile = ref(TOTAL_TILES);

const dragStartPos: Ref<Point | null> = ref(null);
const activeDragId: Ref<number | null> = ref(null);
const groupDragOrigin = ref(new Map<number, Point>());

const draggedId: Ref<number | null> = ref(null);
function isLifted(tile: Tile) {
  return tile.id === draggedId.value || groupDragOrigin.value.has(tile.id);
}

const selection = useSelection();
const { marquee, rect, handleMouseDown } = useMarquee(
  boardRef,
  tiles,
  selection,
);

const {
  diceResult,
  phase,
  buildWall,
  dealHands,
  sortHands,
  tableOriginX,
  brk,
} = useWall(boardRef, tiles, frontMostTile, selection);

const wallBuilt = computed(() => brk.value !== null);
const handsDealt = ref(false);

const { restoreTiles, saveTiles } = useTilePersistence(
  tiles,
  brk,
  tableOriginX,
  handsDealt,
  frontMostTile,
);

restoreTiles();

const isAnimating = computed(() => phase.value !== "idle");
const slideMS = computed(() => {
  return SLIDE_MS[phase.value];
});

const statusMessage = computed(() => {
  if (phase.value === "dealing") {
    return "Dealing hands...";
  }

  if (phase.value === "sorting") {
    return "Sorting hands...";
  }

  if (phase.value === "building") {
    return "Building the wall...";
  }

  if (phase.value === "rolling") {
    return "Rolling dice...";
  }

  if (wallBuilt.value && diceResult.value.total > 0) {
    return `Rolled ${diceResult.value.die1} + ${diceResult.value.die2} = ${diceResult.value.total} → wall breaks on ${diceResult.value.wall}`;
  }

  if (wallBuilt.value && brk.value) {
    return `Rolled ${brk.value.total} on ${brk.value.total}  → wall breaks on ${brk.value.seat}`;
  }
  return "";
});

async function onBuild() {
  await buildWall();
  handsDealt.value = false;
  saveTiles();
}
async function onDealHands() {
  await dealHands();
  handsDealt.value = true;
  selection.reset();
  saveTiles();
}

async function onSortHands() {
  await sortHands();
  saveTiles();
}

function getInitializedPosition(index: number) {
  const TILE_SPACING_X = TILE_WIDTH + (TILE_PADDING - 1);
  const TILE_SPACING_Y = TILE_HEIGHT;
  const LEFT_MARGIN = 10;
  const col = index % TILES_PER_ROW;
  const row = Math.floor(index / TILES_PER_ROW);
  return {
    x: LEFT_MARGIN + col * TILE_SPACING_X,
    y: row * TILE_SPACING_Y,
  };
}

function handleClick(e: MouseEvent, tile: Tile) {
  if (e.shiftKey) {
    selection.toggle(tile.id);
    return;
  }

  if (
    dragStartPos.value &&
    hasMoved(dragStartPos.value, tile, DRAG_THRESHOLD)
  ) {
    dragStartPos.value = null;
    return;
  }

  if (selection.isGroupSelection()) {
    groupTileAction(flipTile);
  } else {
    flipTile(tile);
  }

  saveTiles();
}

function handleContextMenu(event: PointerEvent, tile: Tile) {
  if (event.pointerType === "touch" || event.pointerType === "pen") {
    return;
  }

  if (selection.isGroupSelection()) {
    groupTileAction(rotateTile);
  } else {
    rotateTile(tile);
  }

  saveTiles();
}

function handleLongPress(event: PointerEvent, tile: Tile) {
  if (event.pointerType === "mouse") {
    return;
  }

  rotateTile(tile);

  saveTiles();
}

function handlePick(tile: Tile) {
  dragStartPos.value = {
    x: tile.x,
    y: tile.y,
  };

  draggedId.value = tile.id;

  if (selection.isInGroup(tile.id)) {
    activeDragId.value = tile.id;

    let groupTiles: Tile[] = [];

    selection.selectedIds.value.forEach((id) => {
      if (id === tile.id) {
        return;
      }
      const currentTile = tiles.value.find((t) => t.id === id);
      if (currentTile) {
        groupTiles.push(currentTile);
        groupDragOrigin.value.set(id, {
          x: currentTile.x,
          y: currentTile.y,
        });
      }
    });

    restackTiles(groupTiles);
  }
  bringToFront(tile, frontMostTile);
}

function groupTileAction(tileAction: (tile: Tile) => void) {
  selection.selectedIds.value.forEach((id) => {
    const selectedTile = tiles.value.find((tile) => tile.id === id);
    if (selectedTile) {
      tileAction(selectedTile);
    }
  });
}

function restackTiles(group: Array<Tile>) {
  group.sort((a, b): number => {
    return a.zIndex - b.zIndex;
  });

  group.forEach((t) => bringToFront(t, frontMostTile));
}

function handleTileMove(position: Point, tile: Tile) {
  updateCoords(tile, position);

  if (activeDragId.value === tile.id) {
    if (!dragStartPos.value) {
      return;
    }

    const dx = position.x - dragStartPos.value.x;
    const dy = position.y - dragStartPos.value.y;

    groupDragOrigin.value.forEach((snapshotCoords, id) => {
      const currentTile = tiles.value.find((t) => t.id === id);
      if (currentTile) {
        currentTile.x = snapshotCoords.x + dx;
        currentTile.y = snapshotCoords.y + dy;
      }
    });
  }
}

function handleOnEnd(e: MouseEvent, tile: Tile) {
  activeDragId.value = null;
  draggedId.value = null;
  groupDragOrigin.value = new Map<number, Point>();

  if (!e.shiftKey && !selection.isInGroup(tile.id)) {
    selection.reset();
  }

  saveTiles();
}

function resetTiles() {
  frontMostTile.value = TOTAL_TILES;
  brk.value = null;
  handsDealt.value = false;
  saveTiles();
}

function orderTiles() {
  // Assumes tile index = tile ID in tiles
  tiles.value.forEach((tile) => {
    const pos = getInitializedPosition(tile.id);
    tile.orientation = 0;
    tile.isFaceUp = true;
    tile.x = pos.x;
    tile.y = pos.y;
    tile.zIndex = tile.id;
  });

  resetTiles();
}

function shuffleTiles() {
  const board = boardRef.value;
  const boardWidth = board ? board.clientWidth : TABLE_SIZE;
  const boardHeight = board ? board.clientHeight : MIN_BOARD_HEIGHT;

  shuffle(tiles.value);

  tiles.value.forEach((tile) => {
    tile.isFaceUp = false;
    tile.orientation = 0;
    tile.x = Math.random() * (boardWidth - TILE_WIDTH);
    tile.y = Math.random() * (boardHeight - TILE_HEIGHT);
    tile.zIndex = tile.id;
  });

  resetTiles();
}

function updateCoords(tile: Tile, position: Point) {
  tile.x = position.x;
  tile.y = position.y;
}
</script>

<template>
  <div class="app-header" :class="{ 'is-shrunk': y > 100 }">
    <header>
      <h1>Mahjong</h1>
      <div class="play-buttons">
        <button
          @click="onBuild"
          :disabled="isAnimating"
          :class="{ 'is-done': wallBuilt }"
          title="Shuffle, roll dice, then build and break the wall"
        >
          <span class="step">{{ wallBuilt ? "✓" : "1" }}</span>
          {{ wallBuilt ? "Re-build the Wall" : "Build the Wall" }}
        </button>
        <button
          @click="onDealHands"
          :disabled="isAnimating || !wallBuilt || handsDealt"
          :class="{ 'is-done': wallBuilt && handsDealt }"
          title="Deal hands to each seat"
        >
          <span class="step">{{ handsDealt ? "✓" : "2" }}</span>
          {{ handsDealt ? "Hands Dealt" : "Deal Hands" }}
        </button>
        <button
          @click="onSortHands"
          :disabled="isAnimating || !wallBuilt"
          title="Sort all of the hands on each seat"
        >
          <span class="step">3</span>
          Sort Hands
        </button>
      </div>
    </header>

    <div class="toolbar">
      <div class="tile-button-status">
        <div class="tile-buttons">
          <button
            @click="orderTiles"
            :disabled="isAnimating"
            title="Order every tile and flip them face up"
          >
            Order Tiles
          </button>
          <button
            @click="shuffleTiles"
            :disabled="isAnimating"
            title="Scatter tiles across the board and flip them face down"
          >
            Shuffle Tiles
          </button>
        </div>
        <div class="status-message">
          {{ statusMessage }}
        </div>
      </div>
      <div class="selection-count">
        <button
          v-if="selection.selectedIds.value.size > 0"
          @click="selection.reset"
          title="Click to clear selection"
          class="selection-chip"
        >
          {{ selection.selectedIds.value.size }} selected <span>✕</span>
        </button>
      </div>
    </div>
  </div>

  <div
    ref="board"
    class="board"
    :class="{ building: isAnimating }"
    :style="{
      'min-height': `max(100vh, ${MIN_BOARD_HEIGHT}px)`,
      'min-width': `${MIN_BOARD_WIDTH}px`,
    }"
    @mousedown="handleMouseDown"
  >
    <div
      class="marquee"
      v-show="marquee"
      :style="{
        zIndex: frontMostTile + 1,
        top: rect.top + 'px',
        left: rect.left + 'px',
        width: `${rect.right - rect.left}px`,
        height: `${rect.bottom - rect.top}px`,
      }"
    ></div>
    <TileDraggable
      v-for="(tile, i) in tiles"
      :key="tile.id"
      :container-ref="boardRef"
      class="tile"
      :tile-x="tile.x"
      :tile-y="tile.y"
      :class="{
        selected: selection.selectedIds.value.has(tile.id),
        lifted: isLifted(tile),
      }"
      :style="{
        zIndex: tile.zIndex,
        transitionDelay:
          phase === 'building' ? i * BUILD_STAGGER_MS + `ms` : '0ms',
      }"
      @click="handleClick($event, tile)"
      @contextmenu.prevent="handleContextMenu($event, tile)"
      @pick="handlePick(tile)"
      @move="(position) => handleTileMove(position, tile)"
      @long-press="handleLongPress($event, tile)"
      @end="handleOnEnd($event, tile)"
    >
      <div
        class="tile-3d"
        :style="{
          transform: `rotateZ(${tile.orientation}deg) rotateY(${tile.isFaceUp ? 0 : 180}deg)`,
        }"
      >
        <div class="face front">
          <img :src="tile.src" :alt="tile.name" />
        </div>
        <div class="face back"></div>
      </div>
    </TileDraggable>
    <HandZone
      v-for="seat of SEATS"
      :seat="seat"
      :xOffset="tableOriginX"
      v-show="wallBuilt || phase === 'building'"
    />
  </div>
</template>

<style>
/* Variables */
:root {
  --tile-back: rgb(235, 165, 61);
  --board-background: rgb(45, 110, 84);
  --toolbar-background: rgb(30, 30, 30);
  --toolbar-button: rgba(0, 0, 0);
  --dark: rgb(17, 17, 17);
  --off-white: rgb(244, 239, 231);
  --light-grey: rgb(204, 204, 204);
  --disabled: rgba(153, 153, 153);
  --done: rgb(83, 146, 88);
  --bevel:
    inset 0 2px 1px rgba(255, 255, 255, 0.6),
    inset 0 -2px 2px rgba(0, 0, 0, 0.2);
}

body {
  margin: 0;
  padding: 0;
  font-family: "Nunito Sans Variable", sans-serif;
  background: var(--board-background);
}

/* Header */
.app-header {
  position: sticky;
  transition: 0.1s ease;
  top: 0;
  z-index: 1;
}

header {
  margin: 0;
  padding: 1em;
  background: var(--dark);
  color: var(--off-white);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 2em;
}

h1 {
  font-family: "Playfair Display Variable", serif;
  font-weight: 400;
  font-style: normal;
  font-size: 2em;
  text-transform: uppercase;
}

/* Default Button Styling */
button {
  font-family: "Playfair Display Variable", serif;
  border: 0;
  padding: 1em;
}

button:hover {
  cursor: pointer;
}

button:disabled:hover {
  cursor: default;
}

/* Play Buttons */
.play-buttons {
  display: flex;
  gap: 1em;
  align-items: center;
}

.play-buttons button {
  padding: 1em;
  border-radius: 2em;
  display: flex;
  align-items: center;
  gap: 0.5em;
  font-size: 1.1em;
}

.play-buttons .step {
  border: 1px solid currentColor;
  border-radius: 50%;
  width: 1.5em;
  height: 1.5em;
}

.play-buttons button:disabled {
  background: transparent;
  color: var(--disabled);
  border: 1px solid var(--disabled);
}

.is-done,
.is-done:disabled {
  background: transparent;
  border: 1px solid var(--done);
  color: var(--off-white);
}

/* Toolbar */
.toolbar {
  display: flex;
  justify-content: space-between;
  gap: 2em;
  margin-bottom: 2em;
  padding: 1em;
  align-items: center;
  background: var(--toolbar-background);
  color: var(--off-white);
}

.toolbar .tile-button-status,
.toolbar .tile-buttons {
  display: flex;
  gap: 1em;
  align-items: center;
}

.toolbar button {
  background: var(--off-white);
  color: var(--toolbar-button);
  border-radius: 6px;
  box-shadow: var(--bevel);
}

.toolbar button:hover {
  background: var(--dark);
  color: var(--off-white);
}

.toolbar button:disabled,
.toolbar button:disabled:hover {
  background: var(--light-grey);
  color: var(--disabled);
}

/* Selection Count */
.toolbar .selection-chip {
  border-radius: 4em;
  background: var(--tile-back);
  font-family: "Nunito Sans Variable", sans-serif;
  display: flex;
  gap: 0.5em;
}

.toolbar .selection-chip:hover {
  background: var(--dark);
  color: var(--off-white);
}

.toolbar .selection-chip span {
  display: block;
}

/* Shrunk Header & Toolbar */
.is-shrunk {
  font-size: 0.8em;
}

.is-shrunk header {
  padding: 0.25em 1em;
  gap: 1em;
}

.is-shrunk .toolbar {
  box-shadow: 0 0.5em 1em rgba(0, 0, 0, 0.6);
}

/* Board */
.board {
  position: relative;
  perspective: 800px;
}

/* Marquee Selection */
.marquee {
  position: absolute;
  pointer-events: none;
  border: 2px dashed rgba(0, 0, 0, 0.4);
}

/* Tile */
.tile {
  position: absolute;
  width: v-bind("TILE_WIDTH + `px`");
  height: v-bind("TILE_HEIGHT + `px`");
}

.tile-3d {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.4s;
  cursor: pointer;
  border-radius: 6px;
  box-shadow:
    0 4px 0 var(--tile-back),
    0 6px 6px rgba(0, 0, 0, 0.35);
}

.face {
  position: absolute;
  inset: 0;
  border-radius: 6px;
  background: center / auto no-repeat;
  backface-visibility: hidden;
  padding: v-bind("TILE_PADDING + `px`");
  box-shadow: var(--bevel);
}

.front {
  background-image: url("/img/tiles/Front.svg");
}

.front img {
  width: 100%;
  height: 100%;
}

.front::after,
.back::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
}

.front::after {
  background: linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0.5),
    transparent 45%
  );
}

.back::after {
  background: linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0.4),
    transparent 45%
  );
  mix-blend-mode: soft-light;
}

.back {
  background: var(--tile-back);
  transform: rotateY(180deg);
}

.selected > .tile-3d {
  outline: 3px rgba(0, 0, 0, 0.4) solid;
  outline-offset: -1px;
  border-radius: 3px;
}

.selected > .tile-3d > .face {
  box-shadow: 2px 2px rgba(0, 0, 0, 0.2);
}

/* Tile Animations */
.board.building .tile {
  pointer-events: none;
  transition:
    left v-bind("slideMS + `ms`"),
    top v-bind("slideMS + `ms`");
}

.tile.lifted {
  transition: 200ms;
  filter: drop-shadow(10px 10px 5px rgba(0, 0, 0, 0.2));
}

@media (prefers-reduced-motion: reduce) {
  .board.building .tile {
    transition: 0ms;
  }

  .tile-3d {
    transition: 0ms;
  }
}

@media screen and (max-width: 50em) {
  .toolbar {
    display: block;
  }

  .toolbar .tile-button-status,
  .toolbar .tile-buttons {
    margin: 1em 0;
  }
}
</style>
