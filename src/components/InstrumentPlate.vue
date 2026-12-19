<script setup lang="ts">
import { useId } from "vue";
import ReevePlate from "./ReevePlate.vue";
import type { Investigation } from "@/blog/investigations";
defineProps<{ item: Investigation; active?: boolean }>();
const id = useId();
const gateway = [-42, 10];
const server = [132, -85];
const orbit = [[-150, -44], [-34, -121], server, [156, 68], [25, 136], [-106, 109], gateway];
const worlds = [
  [-144, -77, 35],
  [0, -151, 41],
  [145, -64, 31],
];
</script>
<template>
  <svg
    viewBox="-300 -255 600 510"
    fill="none"
    aria-hidden="true"
    stroke="#aaa6cf"
    :class="{ active }"
    stroke-width="1.5"
    stroke-linejoin="round"
  >
    <defs>
      <linearGradient :id="id + '-metal'" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#565384" />
        <stop offset=".54" stop-color="#222446" />
        <stop offset="1" stop-color="#0c1028" />
      </linearGradient>
      <radialGradient :id="id + '-glass'">
        <stop stop-color="#22666b" />
        <stop offset="1" stop-color="#0a1329" />
      </radialGradient>
      <path
        :id="id + '-star'"
        d="M0-15Q0 0 12 0Q0 0 0 15Q0 0 -12 0Q0 0 0-15"
        fill="#f9dba6"
        stroke="none"
      />
    </defs>
    <g stroke-width=".65" stroke="#918eb7">
      <circle r="205" />
      <circle r="194" stroke-dasharray="2 6" />
      <circle r="150" stroke-dasharray="4 8" />
      <path d="M-274 0H274M0-235V235M-160 -160L160 160M-160 160L160 -160" stroke-dasharray="3 6" />
      <ellipse rx="275" ry="115" transform="rotate(-26)" />
      <ellipse rx="275" ry="115" transform="rotate(26)" />
      <path
        v-for="n in 80"
        :key="n"
        :transform="'rotate(' + n * 4.5 + ')'"
        :d="n % 5 ? 'M0-205V-211' : 'M0-199V-221'"
      />
    </g>
    <use
      v-for="n in 94"
      :key="n"
      :href="'#' + id + '-star'"
      :transform="
        'translate(' +
        (((n * 73) % 552) - 276) +
        ' ' +
        (((n * n * 37) % 443) - 221) +
        ') scale(' +
        (n % 11 ? 0.13 : 0.78) +
        ')'
      "
    />
    <g v-if="item.id === 'syncthing'" class="compasses">
      <g
        v-for="side in [-1, 1]"
        :key="side"
        :transform="'translate(' + side * 136 + ' ' + -side * 44 + ')'"
      >
        <path
          d="M-57 124H57L44 114H-44ZM-28 114L-14 78H14L28 114Z"
          :fill="'url(#' + id + '-metal)'"
        />
        <circle r="93" :fill="'url(#' + id + '-metal)'" stroke="#ecc684" />
        <circle r="85" stroke-width="7" stroke-dasharray="1.5 5.2" stroke="#ecc684" />
        <circle r="76" :fill="'url(#' + id + '-glass)'" />
        <g stroke="#8ec4ca" stroke-width="1" opacity=".65">
          <circle r="39" stroke-dasharray="1 4" />
          <path d="M0-51L9-9L51 0L9 9L0 51L-9 9L-51 0L-9-9Z" />
          <path d="M-33-33L0-9L33-33L9 0L33 33L0 9L-33 33L-9 0Z" />
        </g>
        <g
          fill="#f5dbab"
          stroke="none"
          text-anchor="middle"
          font-family="Georgia, serif"
          font-size="19"
        >
          <text class="north" y="-54">N</text>
          <text x="62" y="7">E</text>
          <text y="69">S</text>
          <text x="-62" y="7">W</text>
        </g>
        <g class="needle" :class="{ eastern: side === 1 }" stroke="#ffda94">
          <path d="M0-51L9 0H-9Z" fill="#ecc684" />
          <path d="M-9 0L0 42L9 0Z" fill="#473957" />
          <path d="M0-51V0H9ZM0 0V42L-9 0Z" fill="#fff2cc" opacity=".55" stroke="none" />
          <circle r="7" fill="#0b0d20" />
          <circle r="2.5" fill="#ecc684" stroke="none" />
        </g>
      </g>
      <g class="signal" stroke="#72efdc" stroke-width="2.5">
        <path
          d="M-118-60Q-39-151 54-110M37-108L54-110L45-125M118 60Q39 151-54 110M-37 108L-54 110L-45 125"
        />
      </g>
      <path d="M0 -32L22 0L0 32L-22 0Z" fill="#181938" stroke="#ecc684" />
      <use :href="'#' + id + '-star'" />
    </g>
    <g v-else-if="item.id === 'wifi'" class="wifi">
      <path
        d="M-150 -44L-34 -121M156 68L25 136L-106 109L-150 -44L-42 10L25 136M-42 10L-34 -121"
        stroke="#ecc684"
      />
      <path
        class="repair"
        :d="`M${server}L${gateway}`"
        stroke="#72efdc"
        stroke-width="2.5"
        pathLength="1"
      />
      <g v-for="(point, n) in orbit" :key="n" :transform="`translate(${point})`">
        <circle r="30" stroke-dasharray="2 5" />
        <circle v-if="point === server" r="21" fill="#0b0d20" stroke-dasharray="5 5" />
        <g :class="{ missing: point === server }">
          <circle r="21" :fill="'url(#' + id + '-glass)'" />
          <use :href="'#' + id + '-star'" />
        </g>
      </g>
      <g
        class="signal"
        transform="translate(52 28)"
        stroke="#72efdc"
        stroke-width="3.5"
        stroke-linecap="round"
      >
        <path d="M-46-4Q0-45 46-4M-32 10Q0-18 32 10M-16 24Q0 10 16 24" />
        <circle cy="37" r="3" />
      </g>
    </g>
    <g v-else-if="item.id === 'ventoy'">
      <g
        v-for="([x, y, r], n) in worlds"
        :key="n"
        class="world"
        :style="{
          transform: active
            ? 'translate(' + x + 'px,' + y + 'px)'
            : 'translate(' + x / 2 + 'px,' + y / 2 + 'px) scale(.65)',
        }"
      >
        <circle :r="r" :fill="'url(#' + id + '-glass)'" stroke="#72efdc" />
        <ellipse
          :rx="r * 1.55"
          :ry="r / 3"
          :transform="'rotate(' + (n * 28 - 35) + ')'"
          stroke="#ecc684"
        />
        <path :d="'M0 ' + -r + 'Q' + r + ' 0 0 ' + r" />
      </g>
      <g transform="translate(0 65) rotate(24)" stroke="#ecc684">
        <path d="M-35-32V-100H35V-32Z" :fill="'url(#' + id + '-metal)'" />
        <path d="M-23-85H-8V-72H-23ZM8-85H23V-72H8Z" fill="#10132e" />
        <rect x="-52" y="-38" width="104" height="144" rx="14" :fill="'url(#' + id + '-metal)'" />
        <rect x="-44" y="-30" width="88" height="128" rx="10" />
        <circle cy="34" r="33" stroke-dasharray="2 4" />
        <path d="M0 3L21 34L0 65L-21 34Z" stroke="#72efdc" />
        <use :href="'#' + id + '-star'" y="34" />
      </g>
    </g>
    <ReevePlate v-else-if="item.id === 'reeve'" :active="active" />
    <g v-else>
      <path
        d="M-118 124V-19Q-118-114 0-174Q118-114 118-19V124Z"
        :fill="'url(#' + id + '-metal)'"
        stroke="#ecc684"
      />
      <path
        d="M-102 124V-19Q-102-108 0-154Q102-108 102-19V124"
        stroke-dasharray="3 6"
        stroke-width="5"
      />
      <path
        d="M-85 124V-19Q-85-90 0-135Q85-90 85-19V124Z"
        :fill="'url(#' + id + '-glass)'"
        stroke="#ecc684"
      />
      <g class="signal" stroke="#72efdc" stroke-width="4">
        <path d="M-40-30L-10-5L-40 20M0 20H40" />
      </g>
      <g v-for="side in [-1, 1]" :key="side" :transform="'scale(' + side + ' 1)'">
        <g class="door">
          <path d="M0-135Q85-90 85-19V124H0Z" :fill="'url(#' + id + '-metal)'" />
          <path d="M17-102Q69-65 69-10V107H17Z" />
          <circle cx="9" cy="27" r="4" fill="#ecc684" />
        </g>
      </g>
      <path d="M-118 124H118L155 156H-155Z" :fill="'url(#' + id + '-metal)'" />
      <path d="M-130 135H130M-141 145H141" />
      <use :href="'#' + id + '-star'" y="-145" />
    </g>
  </svg>
</template>
<style scoped>
.door,
.signal,
.world {
  transition:
    transform 0.7s ease-in-out,
    opacity 0.5s;
}
.needle {
  transform: rotate(-60deg);
  transition: transform 0.7s ease-in-out;
}
.needle.eastern {
  transform: rotate(52deg);
}
.active .needle {
  transform: rotate(0deg);
  transition: transform 1s linear(0, 0.22 15%, 0.82 35%, 1.09 52%, 0.97 72%, 1.01 88%, 1);
}
.north {
  transition: fill 0.2s;
}
.active .north {
  fill: #72efdc;
}
.active .compasses .signal {
  transition-delay: 1s;
}
.signal {
  opacity: 0.24;
}
.active .signal,
.active .missing {
  opacity: 1;
  filter: drop-shadow(0 0 5px #72efdc);
}
/* The server reappears, reaches the gateway, then shows a live signal. */
.wifi {
  --wake: 0.25s;
  --connect: 0.6s;
}
.missing {
  opacity: 0;
  transition: opacity var(--wake) var(--connect);
}
.active .missing {
  transition-delay: 0s;
}
.repair {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset var(--connect) ease-in-out;
}
.active .repair {
  stroke-dashoffset: 0;
  transition-delay: var(--wake);
}
.active .wifi .signal {
  transition: opacity 0.2s calc(var(--wake) + var(--connect) - 0.1s);
}
.door {
  transform-origin: 85px 0;
}
.active .door {
  transform: scaleX(0.15);
}
</style>
