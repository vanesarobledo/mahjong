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
  border: 2px solid;
  display: flex;
  text-align: center;
  justify-content: center;
  align-items: center;
  border-radius: 10px;
}

.hand span {
  text-transform: uppercase;
  font-size: 2.5em;
}

.East {
  background: rgba(255, 107, 107, 0.6);
  border-color: rgb(103, 61, 61);
  color: rgb(103, 61, 61);
}

.West {
  background: rgba(77, 150, 255, 0.6);
  border-color: rgb(58, 76, 116);
  color: rgb(58, 76, 116);
}

.South {
  background: rgba(255, 217, 61, 0.6);
  border-color: rgb(112, 102, 49);
  color: rgb(112, 102, 49);
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.North {
  background: rgba(136, 231, 136, 0.6);
  border-color: rgb(72, 68, 68);
  color: rgb(72, 68, 68);
  writing-mode: vertical-rl;
}
</style>
