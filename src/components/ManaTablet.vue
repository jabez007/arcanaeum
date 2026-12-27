<script setup lang="ts">
import { ref } from "vue";
import type { Stone, Tablet } from "@/conungeon/channels";

const props = defineProps<{ tablet: Tablet; finished: boolean }>();
const emit = defineEmits<{ touch: [stone: Stone]; follow: [index: number] }>();

const stones: { name: Stone; x: number; y: number }[] = [
  { name: "North", x: 320, y: 92 },
  { name: "West", x: 108, y: 272 },
  { name: "East", x: 532, y: 272 },
  { name: "South", x: 320, y: 442 },
];
// Drawn from the first stone to the second, in the order the tablet lists its channels.
const paths = [
  "M320 92C190 62 92 130 108 272",
  "M320 92C290 190 220 262 108 272",
  "M320 92C450 62 548 130 532 272",
  "M320 92C350 190 420 262 532 272",
  "M320 92V442",
  "M108 272C120 372 200 432 320 442",
  "M532 272C520 372 440 432 320 442",
];
// Which end each channel last filled from, so the light travels with the hand.
const forward = ref(paths.map(() => true));

function follow(index: number) {
  forward.value[index] = props.tablet.hand === props.tablet.channels[index].joins[0];
  emit("follow", index);
}
function inReach(index: number) {
  const { hand, channels } = props.tablet;
  return hand !== undefined && channels[index].joins.includes(hand);
}
function describeStone(name: Stone) {
  return props.tablet.hand === name ? `${name} stone, under your hand` : `${name} stone`;
}
</script>
<template>
  <svg viewBox="0 0 640 534" :class="{ finished }" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient id="mana-stone" x2=".4" y2="1">
        <stop stop-color="#7a5bd0" />
        <stop offset="1" stop-color="#2b2360" />
      </linearGradient>
    </defs>
    <g aria-hidden="true" fill="none">
      <path
        d="M84 24L238 12L402 18L566 10L618 62L628 214L618 372L624 470L570 522L420 516L256 526L78 518L18 466L24 330L12 196L22 72Z"
        fill="#1c1e3c"
        stroke="#8a86b8"
        stroke-width="2"
      />
      <path
        d="M92 38L238 27L402 33L560 25L603 68L613 214L603 372L609 464L564 507L420 501L256 511L84 503L33 460L39 330L27 196L36 78Z"
        stroke="#8a86b8"
        opacity=".35"
      />
      <path
        d="M52 112L70 128L66 146M588 402L572 414L576 432M214 474L226 488M430 40L438 54L452 58M588 120L578 130"
        stroke="#8a86b8"
        opacity=".55"
      />
    </g>

    <g
      v-for="(channel, index) in tablet.channels"
      :key="channel.name"
      class="channel"
      :class="{ lit: channel.lit, near: inReach(index) }"
      role="button"
      tabindex="0"
      :aria-label="`${channel.name} channel, ${channel.joins.join(' to ')}`"
      :aria-pressed="channel.lit"
      :aria-disabled="finished || !inReach(index)"
      @click="follow(index)"
      @keydown.enter.space.prevent="follow(index)"
    >
      <path class="reach" :d="paths[index]" />
      <path class="edge" :d="paths[index]" />
      <path class="groove" :d="paths[index]" />
      <path
        v-if="channel.lit"
        class="mana"
        :d="paths[index]"
        pathLength="1"
        :style="{ '--from': forward[index] ? 1 : -1 }"
      />
    </g>

    <g
      v-for="stone in stones"
      :key="stone.name"
      class="stone"
      :class="{ held: tablet.hand === stone.name }"
      :transform="`translate(${stone.x} ${stone.y})`"
      role="button"
      tabindex="0"
      :aria-label="describeStone(stone.name)"
      :aria-pressed="tablet.hand === stone.name"
      :aria-disabled="finished || tablet.hand !== undefined"
      @click="emit('touch', stone.name)"
      @keydown.enter.space.prevent="emit('touch', stone.name)"
    >
      <circle class="ring" r="55" />
      <path class="gem" d="M-20-44H20L44-20V20L20 44H-20L-44 20V-20Z" fill="url(#mana-stone)" />
      <path
        class="facet"
        d="M-13-29H13L29-13V13L13 29H-13L-29 13V-13ZM-20-44L-13-29M20-44L13-29M44-20L29-13M44 20L29 13M20 44L13 29M-20 44L-13 29M-44 20L-29 13M-44-20L-29-13"
      />
      <text y="6">{{ stone.name }}</text>
    </g>
  </svg>
</template>
<style scoped>
svg {
  display: block;
  width: 100%;
  max-width: 620px;
  margin: auto;
}
.channel,
.stone {
  cursor: pointer;
  outline: none;
  box-shadow: none;
}
.channel path {
  fill: none;
}
.reach {
  stroke: transparent;
  stroke-width: 42;
}
.edge {
  stroke: #6d699c;
  stroke-width: 19;
  transition: stroke 0.25s;
}
.groove {
  stroke: #090b1b;
  stroke-width: 15;
}
.near .edge {
  stroke: #b7a47e;
}
.channel:is(:hover, :focus-visible) .edge {
  stroke: var(--arcanaeum-text);
}
.channel:focus-visible .edge {
  stroke-width: 24;
}
.mana {
  stroke: var(--arcanaeum-mint);
  stroke-width: 6;
  stroke-dasharray: 1;
  filter: drop-shadow(0 0 5px #72efdc);
  animation: fill 0.6s ease-out;
}
@keyframes fill {
  from {
    stroke-dashoffset: var(--from);
  }
}
.ring {
  fill: transparent;
  stroke: transparent;
  stroke-width: 3;
  transition: stroke 0.25s;
}
.gem {
  stroke: #a98bf0;
  stroke-width: 2;
}
.facet {
  fill: none;
  stroke: #a98bf0;
  opacity: 0.5;
}
.held .ring {
  fill: #1c1e3c;
  stroke: var(--arcanaeum-brass);
  filter: drop-shadow(0 0 8px #ecc684);
}
.held .gem {
  stroke: var(--arcanaeum-brass);
}
.stone:is(:hover, :focus-visible) .gem {
  stroke: var(--arcanaeum-text);
}
.stone:focus-visible .ring {
  stroke: var(--arcanaeum-text);
}
text {
  font: 17px var(--arcanaeum-font-display);
  fill: var(--arcanaeum-text);
  text-anchor: middle;
}
.finished :is(.channel, .stone) {
  cursor: default;
}
</style>
