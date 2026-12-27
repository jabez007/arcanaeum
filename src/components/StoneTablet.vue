<script setup lang="ts">
import { type Board } from "@/conungeon/stones";

defineProps<{ board: Board; finished: boolean }>();
defineEmits<{ slide: [stone: number] }>();

/** A point on the carving, measured clockwise from the top around its center. */
function at(turn: number, radius: number) {
  const angle = 2 * Math.PI * turn;
  return `${(200 + radius * Math.sin(angle)).toFixed(1)} ${(200 - radius * Math.cos(angle)).toFixed(1)}`;
}

// Two strands wave around the ring and cross 24 times. Each piece spans one crossing, and the
// strands take turns passing over, which weaves the knot.
const crossings = 24;
const knot = [0, 1].flatMap((layer) =>
  Array.from({ length: crossings }, (_, crossing) => {
    const strand = (crossing + layer) % 2 ? 1 : -1;
    const points = Array.from({ length: 13 }, (_, step) => {
      const position = crossing + step / 12 - 0.5;
      return at(position / crossings, 146 + strand * 11 * Math.sin(Math.PI * position));
    });
    return "M" + points.join("L");
  }),
);

const runes = [
  "M0-9V9M0-9L6-4L0 1",
  "M-4 9V-9L4-3V9",
  "M0-9V9M0-6L6-1M0 0L6 5",
  "M-5-9L5 9M5-9L-5 9",
  "M0-9V9M-6-3L0-9L6-3",
  "M-4-9V9M4-9V9M-4-3L4 3",
  "M0-9V9M-6-7L0-1L6-7",
  "M4-9L-4-3L4 3L-4 9",
];

const branches = [
  { path: "M-9-8C-24-40-58-32-92-50", width: 7 },
  { path: "M-52-37C-66-18-90-16-112-20", width: 4 },
  { path: "M-46-35C-54-58-68-72-84-82", width: 4 },
  { path: "M-6-12C-10-48-28-76-44-104", width: 6 },
  { path: "M-21-64C-12-84-10-98-13-117", width: 4 },
];
const roots = [
  { path: "M-12 54C-30 74-58 66-92 78", width: 6 },
  { path: "M-8 57C-20 84-38 94-62 100", width: 5 },
  { path: "M-3 59C-6 84-14 100-20 118", width: 4 },
  { path: "M-46 70C-68 58-92 56-114 48", width: 3.5 },
];
const leaves = [
  [-92, -50, -70],
  [-112, -20, -95],
  [-84, -82, -45],
  [-44, -104, -25],
  [-13, -117, -5],
  [-74, -44, -20],
  [-84, -18, -140],
  [-62, -65, -100],
  [-30, -82, -80],
  [-32, -88, 25],
  [-14, -92, 40],
  [-68, -28, -150],
];
</script>
<template>
  <div class="tablet" :class="{ finished }">
    <svg class="bed" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <g id="tree-of-life" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <g stroke="#a98bf0" stroke-width="1.8">
            <path
              v-for="n in 24"
              :key="n"
              :d="runes[(n * 3) % 8]"
              :transform="`rotate(${n * 15} 200 200) translate(200 21)`"
            />
          </g>
          <template v-for="(piece, index) in knot" :key="index">
            <path :d="piece" stroke="#1d1a40" stroke-width="13" stroke-linecap="butt" />
            <path :d="piece" stroke="#ecc684" stroke-width="7" />
            <path :d="piece" stroke="#3b2f63" stroke-width="3" />
          </template>
          <g v-for="side in [1, -1]" :key="side" :transform="`translate(200 200) scale(${side} 1)`">
            <path
              v-for="{ path, width } in [...branches, ...roots]"
              :key="path"
              :d="path"
              :stroke-width="width"
              stroke="#ecc684"
            />
            <path
              v-for="[x, y, turn] in leaves"
              :key="`${x} ${y}`"
              d="M0 0Q8-8 0-20Q-8-8 0 0"
              :transform="`translate(${x} ${y}) rotate(${turn})`"
              fill="#1d6d70"
              stroke="#72efdc"
              stroke-width="1.4"
            />
          </g>
          <path
            transform="translate(200 200)"
            d="M-17 62C-7 36-8 8-13-14L0-5L13-14C8 8 7 36 17 62Q0 52-17 62Z"
            fill="#ecc684"
          />
          <path
            transform="translate(200 200)"
            d="M-6 48C0 30 5 16 3 2M4 50C6 36 8 24 6 12"
            stroke="#3b2f63"
            stroke-width="2"
          />
        </g>
      </defs>
      <use href="#tree-of-life" />
    </svg>
    <button
      v-for="stone in 15"
      :key="stone"
      type="button"
      :style="{
        transform: `translate(${(board.indexOf(stone) % 4) * 100}%, ${Math.floor(board.indexOf(stone) / 4) * 100}%)`,
      }"
      :aria-label="`Stone ${stone}, row ${Math.floor(board.indexOf(stone) / 4) + 1}, column ${(board.indexOf(stone) % 4) + 1}`"
      :aria-disabled="finished"
      @click="$emit('slide', stone)"
    >
      <!-- Each stone is a window onto its own part of the carving. -->
      <svg
        :viewBox="`${((stone - 1) % 4) * 100} ${Math.floor((stone - 1) / 4) * 100} 100 100`"
        aria-hidden="true"
      >
        <use href="#tree-of-life" />
      </svg>
      <span aria-hidden="true">{{ stone }}</span>
    </button>
  </div>
</template>
<style scoped>
.tablet {
  position: relative;
  /* Leave room for the frame, which is drawn outside the box. */
  width: calc(100% - 24px);
  max-width: 540px;
  aspect-ratio: 1;
  margin: 12px auto;
  background: #0d0f22;
  border-radius: 14px;
  box-shadow:
    0 0 0 10px #1c1e3c,
    0 0 0 12px #8a86b8;
}
.bed {
  position: absolute;
  inset: 0;
  opacity: 0.13;
  transition: opacity 0.8s;
}
.finished .bed {
  opacity: 1;
}
button {
  position: absolute;
  top: 0;
  left: 0;
  width: 25%;
  height: 25%;
  padding: 0;
  background: none;
  border: none;
  cursor: pointer;
  transition: transform 0.22s ease-out;
}
button svg {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(150deg, #37306a, #1d1a40);
  border: 1px solid #a98bf0;
  border-radius: 9px;
}
button:hover svg {
  border-color: var(--arcanaeum-text);
}
button:focus-visible {
  z-index: 1;
}
span {
  position: absolute;
  left: 7%;
  top: 4%;
  font: clamp(0.8rem, 2.4vw, 1.05rem) var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
  text-shadow:
    0 0 4px #1d1a40,
    0 0 4px #1d1a40,
    0 0 4px #1d1a40;
}
.finished button {
  cursor: default;
}
.finished button svg {
  border-color: #a98bf055;
}
</style>
