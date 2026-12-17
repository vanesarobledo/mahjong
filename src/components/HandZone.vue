<script setup lang="ts">
import type { Seat } from "@/utils/wall.ts";
import { handZoneRect } from "@/utils/hand.ts";

const props = defineProps<{
  seat: Seat;
  xOffset: number;
}>();

const handRect = handZoneRect(props.seat);
</script>

<template>
  <div
    :class="seat"
    class="hand"
    :style="{
      top: `${handRect.top}px`,
      left: `${handRect.left + xOffset}px`,
      height: `${handRect.bottom - handRect.top}px`,
      width: `${handRect.right - handRect.left}px`,
    }"
  >
    <span>{{ props.seat }}</span>
  </div>
</template>

<style scoped>
.hand {
  position: absolute;
  pointer-events: none;
  z-index: -1;
  display: flex;
  text-align: center;
  justify-content: center;
  align-items: center;
  border-radius: 16px;
  background: rgba(0, 0, 0, 0.2);

  /* Styling from Claude Prototype */
  --sunk: inset 0 2px 8px rgba(0, 0, 0, 0.2);
}

.hand span {
  font:
    2em "Playfair Display Variable",
    serif;
  text-transform: uppercase;
  letter-spacing: 0.4em;
  color: rgba(244, 239, 231, 0.7);
  text-shadow: 0 1px 5px rgba(0, 0, 0, 0.6);
}

.East {
  box-shadow:
    inset 0 -4px 0 rgb(230, 110, 100),
    var(--sunk);
}

.West {
  box-shadow:
    inset 0 4px 0 rgb(110, 160, 235),
    var(--sunk);
}

.South {
  box-shadow:
    inset 4px 0 0 rgb(235, 200, 80),
    var(--sunk);
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.North {
  box-shadow:
    inset 4px 0 0 rgb(170, 220, 150),
    var(--sunk);
  writing-mode: vertical-rl;
}
</style>
