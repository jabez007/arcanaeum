<script setup lang="ts">
import { ref } from "vue";
import { laptop } from "@/blog/investigations";

defineProps<{ active?: string; interactive?: boolean }>();
const hover = ref("");
const awake = ref(false);
const markers = [
  { x: 494, y: 419, line: "M350 367L403 419H475" },
  { x: 79, y: 95, line: "M204 149L149 95H98" },
  { x: 564, y: 272, line: "M440 307L518 272H545" },
];
</script>
<template>
  <svg
    :aria-hidden="!interactive"
    :data-chapter="hover || active"
    :class="{ awake }"
    viewBox="0 0 600 510"
    fill="none"
    stroke="#afacdf"
  >
    <defs>
      <path id="deck" d="M99 331L312 274L503 328L293 405Z" />
      <linearGradient id="lid" x2="1" y2="1">
        <stop stop-color="#474372" />
        <stop offset="1" stop-color="#10152e" />
      </linearGradient>
      <radialGradient id="screen">
        <stop stop-color="#224354" />
        <stop offset="1" stop-color="#0a1329" />
      </radialGradient>
      <pattern id="lines" width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 5L5 0" stroke="#9591c9" stroke-width=".65" />
      </pattern>
      <path id="star" d="M0-14Q0 0 10 0Q0 0 0 14Q0 0 -10 0Q0 0 0-14" fill="#ffdf9f" stroke="none" />
    </defs>
    <g transform="translate(307 249)" stroke="#9b9ad0" stroke-width=".65">
      <circle r="207" />
      <circle r="198" stroke-dasharray="1 6" stroke-width="5" />
      <circle r="162" stroke-dasharray="3 7" />
      <circle r="149" />
      <ellipse rx="282" ry="109" transform="rotate(-28)" />
      <ellipse rx="275" ry="86" transform="rotate(22)" />
      <path d="M0-238V237M-253 0H246M-180 -180L180 180M-180 180L180 -180" stroke-dasharray="3 5" />
      <path
        v-for="n in 60"
        :key="n"
        :transform="'rotate(' + n * 6 + ')'"
        :d="n % 5 ? 'M0-207V-213' : 'M0-207V-222'"
      />
    </g>
    <use
      v-for="n in 80"
      :key="n"
      href="#star"
      :transform="
        'translate(' +
        (20 + ((n * 73) % 550)) +
        ' ' +
        (25 + ((n * n * 37) % 447)) +
        ') scale(' +
        (n % 11 ? 0.12 : 0.85) +
        ')'
      "
    />
    <g class="laptop" stroke="#c5c3ed" stroke-width="1.5" stroke-linejoin="round">
      <path d="M93 358L305 293L500 349L288 438Z" fill="url(#lines)" opacity=".7" stroke="none" />
      <path d="M99 331L312 274L503 328V341L293 418L99 345Z" fill="url(#lid)" />
      <use href="#deck" fill="#414468" />
      <path d="M310 278L448 319L311 364L175 321Z" fill="#090d1e" />
      <g transform="matrix(1 .3 -1.55 .49 310 282)" fill="#141831" stroke-width="1">
        <rect
          v-for="n in 65"
          :key="n"
          :x="((n - 1) % 13) * 10"
          :y="Math.floor((n - 1) / 13) * 16"
          width="8"
          height="13"
          rx="1"
        />
      </g>
      <path d="M217 343L279 362L241 375L178 355Z M293 405V418 M483 342L453 353" />
      <g class="lid">
        <path
          d="M312 274L296 119Q296 107 308 113L466 150Q477 152 478 164L503 328Z"
          fill="url(#lid)"
        />
        <path
          d="M312 274L290 117Q289 106 300 109L457 149Q468 151 470 163L495 326Z"
          fill="#191c38"
        />
        <g class="display" transform="matrix(1 .26 .145 1 302 121)">
          <rect width="156" height="145" rx="3" fill="url(#screen)" />
          <g stroke="#72efdc">
            <circle cx="78" cy="72" r="52" stroke-dasharray="1 4" />
            <circle cx="78" cy="72" r="46" />
            <path d="M28 72Q78 11 128 72Q78 133 28 72Z" />
            <circle cx="78" cy="72" r="27" />
            <path d="M78 25V119M16 72H140" stroke-dasharray="2 4" />
            <use href="#star" transform="translate(78 72) scale(1.36)" />
          </g>
        </g>
      </g>
      <use class="cover" href="#deck" fill="url(#lid)" />
      <path class="rim" d="M130 223L503 328" stroke-width="2.5" stroke-linecap="round" />
      <path class="power" d="M343 394L358 389" stroke="#72efdc" stroke-width="3" />
    </g>
    <g class="wifi" stroke="#72efdc" stroke-width="2" stroke-linecap="round">
      <path d="M162 167Q204 119 246 167M175 180Q204 147 233 180M189 193Q204 176 219 193" />
      <circle cx="204" cy="206" r="3" fill="#72efdc" />
    </g>
    <g
      v-for="(mark, index) in markers"
      :key="mark.x"
      stroke="#ecc684"
      :transform="'translate(' + mark.x + ' ' + mark.y + ')'"
    >
      <path :d="mark.line" :transform="'translate(' + -mark.x + ' ' + -mark.y + ')'" />
      <circle
        r="19"
        fill="#11152b"
        :class="{ selected: (hover || active) === laptop.chapters[index].number }"
      />
      <text
        y="6"
        fill="#ecc684"
        stroke="none"
        font-family="Georgia"
        font-size="19"
        text-anchor="middle"
      >
        {{ laptop.chapters[index].number }}
      </text>
      <a
        v-if="interactive"
        :href="$router.resolve('/blog/' + laptop.chapters[index].slug).href"
        :aria-label="laptop.chapters[index].label"
        @mouseenter="hover = laptop.chapters[index].number"
        @mouseleave="hover = ''"
        @focus="hover = laptop.chapters[index].number"
        @blur="hover = ''"
      >
        <circle r="33" fill="transparent" stroke="none" />
      </a>
    </g>
    <g
      v-if="interactive"
      class="watcher"
      role="button"
      tabindex="0"
      aria-label="Wake the watcher"
      :aria-pressed="awake"
      @click="awake = !awake"
      @keydown.enter.prevent="awake = !awake"
      @keydown.space.prevent="awake = !awake"
    >
      <circle cx="307" cy="42" r="33" stroke="none" fill="transparent" />
      <use href="#star" transform="translate(307 42)" />
    </g>
    <g v-if="awake" pointer-events="none" aria-hidden="true" fill="#ecc684" stroke="none">
      <text
        x="300"
        y="497"
        text-anchor="middle"
        font-family="var(--arcanaeum-font-display)"
        font-size="22"
      >
        The watcher keeps the Spire awake.
      </text>
      <use
        v-for="n in 12"
        :key="n"
        href="#star"
        :transform="'rotate(' + n * 30 + ' 307 249) translate(307 19) scale(.55)'"
      />
    </g>
  </svg>
</template>

<style scoped>
.watcher {
  cursor: pointer;
}
.watcher:hover,
.watcher:focus-visible,
.awake .display,
.selected,
[data-chapter="II"] .wifi,
[data-chapter="III"] .power,
[data-chapter="I"] .display {
  filter: drop-shadow(0 0 6px #72efdc);
}
.selected,
.awake .wifi,
[data-chapter="II"] .wifi,
[data-chapter="III"] .power {
  stroke-width: 4;
}
@property --arcanaeum-lid-angle {
  syntax: "<angle>";
  inherits: true;
  initial-value: 0deg;
}
.laptop {
  --arcanaeum-lid-angle: 0deg;
  --edge-on: 52deg;
  transition: --arcanaeum-lid-angle 0.65s ease-in-out;
}
[data-chapter="III"] .laptop {
  --arcanaeum-lid-angle: 90deg;
}
.lid,
.cover {
  /* Work along the hinge from (312, 274) to (503, 328). Only the axis
     perpendicular to it changes as the lid swings toward the viewer. */
  --hinge: atan2(54, 191);
  transform-origin: 312px 274px;
  transform: rotate(var(--hinge)) matrix(1, 0, var(--slide), var(--rise), 0, 0)
    rotate(calc(-1 * var(--hinge)));
  /* Firefox can still paint strokes on a fully flattened SVG group. */
  opacity: clamp(0, calc(100 * var(--rise)), 1);
}
.rim {
  --tilt: sin(var(--arcanaeum-lid-angle) - var(--edge-on));
  opacity: clamp(0, calc(1 - 12 * max(var(--tilt), -1 * var(--tilt))), 1);
}
/* Project each face from its drawn position to the shared edge. */
.lid {
  --turn: min(var(--edge-on), var(--arcanaeum-lid-angle));
  --rise: calc(sin(var(--edge-on) - var(--turn)) / sin(var(--edge-on)));
  --slide: sin(var(--turn));
}
.cover {
  --range: calc(90deg - var(--edge-on));
  --turn: min(var(--range), 90deg - var(--arcanaeum-lid-angle));
  --rise: calc(sin(var(--range) - var(--turn)) / sin(var(--range)));
  /* Parallel reach of the closed and open corners, in units of deck depth. */
  --slide: calc(1.68 * (1 - cos(var(--turn))) - 0.58 * sin(var(--turn)));
}
.display {
  opacity: clamp(0, calc(3 * var(--rise)), 1);
}
@supports not (transform: rotate(atan2(54, 191))) {
  .cover,
  .rim {
    display: none;
  }
}
[data-chapter="I"] .display {
  animation: boot 0.65s ease-out;
}
@keyframes boot {
  from {
    opacity: 0.12;
  }
  to {
    opacity: 1;
  }
}
</style>
