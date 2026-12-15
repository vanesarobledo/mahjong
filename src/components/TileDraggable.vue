<script setup lang="ts">
import { onLongPress, type Position, useDraggable } from "@vueuse/core";
import { ref, useTemplateRef, watch } from "vue";

const props = defineProps<{
  tileX: number;
  tileY: number;
  containerRef: HTMLElement | null;
}>();

const emit = defineEmits<{
  (e: "pick"): void;
  (e: "move", position: Position): void;
  (e: "end", event: MouseEvent): void;
  (e: "longPress", event: PointerEvent): void;
}>();

const el = useTemplateRef("el");
const isLongPressed = ref(false);

const { x, y, position, style } = useDraggable(el, {
  initialValue: { x: props.tileX, y: props.tileY },
  containerElement: () => props.containerRef,
  preventDefault: true,
  onStart: () => emit("pick"),
  onMove: (position) => emit("move", position),
  onEnd: (position, event) => emit("end", event),
});

onLongPress(el, (event) => emit("longPress", event), {
  onMouseUp: (_duration, _distance, isLongPress) => {
    isLongPressed.value = isLongPress;
  },
});

function captureClick(event: MouseEvent) {
  if (isLongPressed.value) {
    event.stopImmediatePropagation();
  }
}

watch([() => props.tileX, () => props.tileY], ([newX, newY]) => {
  if (x.value === newX && y.value === newY) {
    return;
  }
  position.value = { x: newX, y: newY };
});
</script>

<template>
  <div
    ref="el"
    :style="style"
    class="tile-wrapper"
    @click.capture="captureClick($event)"
  >
    <slot />
  </div>
</template>

<style scoped>
.tile-wrapper {
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
}
</style>
