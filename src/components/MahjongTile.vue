<script setup lang="ts">
import type { Position } from "@vueuse/core";
import TileDraggable from "@/components/TileDraggable.vue";
import type { Tile } from "@/types.ts";
import { TILE_HEIGHT, TILE_PADDING, TILE_WIDTH } from "@/constants/layout.ts";

defineProps<{
  tile: Tile;
  containerRef: HTMLElement | null;
  isSelected: boolean;
  isLifted: boolean;
}>();

const emit = defineEmits<{
  (e: "pick"): void;
  (e: "move", position: Position): void;
  (e: "end", event: MouseEvent): void;
  (e: "longPress", event: PointerEvent): void;
}>();
</script>

<template>
  <TileDraggable
    class="tile"
    :class="{ 'is-selected': isSelected, 'is-lifted': isLifted }"
    :style="{ zIndex: tile.zIndex }"
    :container-ref="containerRef"
    :tile-x="tile.x"
    :tile-y="tile.y"
    @pick="emit('pick')"
    @move="(position) => emit('move', position)"
    @end="(event) => emit('end', event)"
    @long-press="(event) => emit('longPress', event)"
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
</template>

<style scoped>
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

.is-selected > .tile-3d {
  outline: 3px rgba(0, 0, 0, 0.4) solid;
  outline-offset: -1px;
  border-radius: 3px;
}

.is-selected > .tile-3d > .face {
  box-shadow: 2px 2px rgba(0, 0, 0, 0.2);
}

.tile.is-lifted {
  transition: 200ms;
  filter: drop-shadow(10px 10px 5px rgba(0, 0, 0, 0.2));
}

@media (prefers-reduced-motion: reduce) {
  .tile-3d {
    transition: 0ms;
  }
}
</style>
