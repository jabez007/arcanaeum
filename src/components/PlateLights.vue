<script setup lang="ts">
import { computed, ref } from "vue";

const paused = ref(false);
const action = computed(() => (paused.value ? "Resume floating lights" : "Pause floating lights"));

// Anchor the lights around the outer rings. The first nine also fit the mobile drawing.
// Each point gives left and top percentages, then seconds into the animation.
const points = [
  [7, 50, 7],
  [94, 56, 11],
  [17, 26, 9],
  [77, 18, 12],
  [14, 84, 14],
  [83, 66, 4],
  [68, 90, 8],
  [39, 16, 15],
  [5, 72, 1],
  [89, 32, 3],
  [25, 51, 2],
  [32, 86, 8],
  [18, 60, 14],
  [90, 83, 12],
  [64, 21, 7],
  [56, 86, 15],
] as const;
</script>

<template>
  <div class="plate-lights">
    <div class="lights" :class="{ paused }" aria-hidden="true">
      <span
        v-for="([x, y, offset], index) in points"
        :key="index"
        :style="{ left: x + '%', top: y + '%', animationDelay: '-' + offset + 's' }"
      ></span>
    </div>
    <button type="button" :aria-label="action" :title="action" @click="paused = !paused">
      <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="currentColor">
        <path :d="paused ? 'M6 3L17 10L6 17Z' : 'M5 4H8V16H5ZM12 4H15V16H12Z'" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.plate-lights {
  position: relative;
  pointer-events: none;
}
.lights {
  position: absolute;
  inset: 0;
  z-index: -1;
  filter: brightness(var(--plate-brightness, 1));
  mask-image:
    linear-gradient(transparent, black 12% 88%, transparent),
    linear-gradient(to right, transparent, black 10% 90%, transparent);
  mask-composite: intersect;
}
.lights::before,
.lights::after {
  content: "";
  position: absolute;
  aspect-ratio: 1;
  width: 38%;
  left: 0;
  top: 28%;
  color: var(--arcanaeum-mint);
  background: radial-gradient(closest-side, currentColor, transparent 97%);
  opacity: 0.21;
  animation: wander 18s -4s ease-in-out infinite;
}
.lights::after {
  color: var(--arcanaeum-violet);
  top: 14%;
  left: 59%;
  width: 42%;
  animation: wander 23s -13s ease-in-out infinite reverse;
}
@keyframes wander {
  0%,
  100% {
    transform: translate(-8%, 6%) scale(0.95);
    opacity: 0.15;
  }
  33% {
    transform: translate(14%, -24%) scale(1.1);
    opacity: 0.26;
  }
  68% {
    transform: translate(20%, 16%) scale(0.86);
    opacity: 0.18;
  }
}
span {
  position: absolute;
  border-radius: 50%;
  color: var(--arcanaeum-brass);
  width: 3px;
  aspect-ratio: 1;
  background: currentColor;
  box-shadow:
    0 0 5px 1px currentColor,
    0 0 14px 3px currentColor;
  opacity: 0.6;
  animation: ascend 14s linear infinite;
}
span:nth-child(3n + 1) {
  color: var(--arcanaeum-mint);
  width: 4px;
  animation-duration: 18s;
}
span:nth-child(3n + 2) {
  color: var(--arcanaeum-violet);
  width: 5px;
  animation-duration: 21s;
}
@keyframes ascend {
  0% {
    transform: translate(0, 80px) scale(0.45);
    opacity: 0;
  }
  28% {
    transform: translate(10px, 35px) scale(0.8);
    opacity: 0.85;
  }
  65% {
    transform: translate(-7px, -24px);
    opacity: 0.68;
  }
  100% {
    transform: translate(4px, -80px) scale(0.6);
    opacity: 0;
  }
}
.paused::before,
.paused::after,
.paused span {
  animation-play-state: paused;
}
button {
  position: absolute;
  z-index: 1;
  right: 0;
  bottom: 0;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: none;
  color: var(--arcanaeum-muted);
  pointer-events: auto;
  cursor: pointer;
}
button:hover,
button:focus-visible {
  color: var(--arcanaeum-brass);
}
@media (max-width: 850px) {
  span:nth-child(n + 10) {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  button {
    display: none;
  }
}
</style>
