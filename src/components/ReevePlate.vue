<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";

const props = defineProps<{ active?: boolean }>();
const id = useId();
const progress = ref(props.active ? 1 : 0);
const crossingMs = 2600;
const swing = 0.22; // Fraction of the trip spent opening or closing the door.

// One reversible timeline keeps the door clear of Reeve, even on a mid-stride click.
watch(
  () => props.active,
  (outbound, _, onCleanup) => {
    const target = outbound ? 1 : 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      progress.value = target;
      return;
    }
    const start = progress.value;
    const time = performance.now();
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      const elapsed = Math.max(0, now - time) / crossingMs;
      progress.value = outbound ? Math.min(1, start + elapsed) : Math.max(0, start - elapsed);
      if (progress.value !== target) frame = requestAnimationFrame(tick);
    }
    onCleanup(() => cancelAnimationFrame(frame));
  },
);

// The floor projects a step along either axis to (±1, 0.46). Rotate about the far jamb.
const hinge = computed(() => {
  const opening = Math.min(1, Math.min(progress.value, 1 - progress.value) / swing);
  const angle = ((1 - Math.cos(opening * Math.PI)) * Math.PI) / 4;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return `matrix(${c + s} ${(s - c) * 0.46} 0 1 45 -20.7)`;
});
const walk = computed(() => Math.max(0, Math.min(1, (progress.value - swing) / (1 - swing * 2))));
const returning = computed(() => !props.active && progress.value > swing / 2);
const x = computed(() => -118 + walk.value * 216);
const stride = computed(() => Math.sin(walk.value * 10 * Math.PI));
const furrows = [-84, -45, 45, 84];
</script>

<template>
  <g transform="translate(0 40)" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient :id="id + '-oak'" x2="0" y2="1">
        <stop stop-color="#cc8853" />
        <stop offset="1" stop-color="#552c39" />
      </linearGradient>
      <linearGradient :id="id + '-brass'" x2=".25" y2="1">
        <stop stop-color="#fff1ba" />
        <stop offset=".5" stop-color="#e4a65e" />
        <stop offset="1" stop-color="#9c5240" />
      </linearGradient>
      <g :id="id + '-wheat'" stroke="#ffda87">
        <path d="M0 0V-36M0-6Q-2-17-10-18M0-5Q2-13 9-14" fill="none" stroke="#acbb74" />
        <path
          d="M0-34Q-5-40 0-47Q5-40 0-34M0-29Q-7-30-7-38Q0-35 0-29M0-23Q7-26 7-34Q0-31 0-23M0-18Q-7-20-7-29Q0-26 0-18"
          fill="#ecac4c"
          stroke-width=".9"
        />
      </g>
      <g :id="id + '-row'">
        <g v-for="u in [34, 70, 106]" :key="u" :transform="`translate(${u} ${u * 0.46})`">
          <use :href="'#' + id + '-wheat'" transform="translate(-12 2) scale(.77) rotate(-11)" />
          <use :href="'#' + id + '-wheat'" transform="translate(11 5) scale(.89) rotate(9)" />
          <use :href="'#' + id + '-wheat'" />
        </g>
      </g>
      <g :id="id + '-jamb'" stroke="#bf9d83">
        <path d="M-10-148L0-143V4L-10 0Z" fill="#26213b" />
        <path d="M0-143L10-148V0L0 4Z" fill="#595076" />
        <path
          d="M-13-16L0-10L13-16V0L0 6L-13 0ZM-13-148L0-142L13-148V-134L0-128L-13-134Z"
          fill="#493550"
          stroke="#efc085"
        />
        <path d="M0-135V-143M0-10V6M5-116V-29" stroke="#ecc684" />
      </g>
    </defs>

    <!-- A cutaway of the paved floor, threshold, tilled rows and irrigation channel. -->
    <g stroke="#9288ba" stroke-width="1.2">
      <path d="M-273-29L63 126V164L-273 9Z" fill="#232040" />
      <path d="M63 126L273 29V67L63 164Z" fill="#14182f" />
      <path d="M-273-17L63 138L273 41M-273 2L63 157L273 60" opacity=".65" />
      <path v-for="n in 7" :key="n" :d="`M${-273 + n * 42} ${-29 + n * 19.32}v38`" />
      <path v-for="n in 4" :key="n" :d="`M${63 + n * 42} ${126 - n * 19.32}v38`" />
      <g transform="matrix(1 .46 -1 .46 0 0)">
        <rect x="-168" y="-105" width="336" height="210" fill="#39395e" />
        <rect y="-105" width="168" height="210" fill="#28534e" />
        <path d="M0-105V-21H126V-105ZM0 21V105H126V21Z" fill="#523646" stroke="#b08168" />
        <path v-for="y in furrows" :key="y" :d="`M0 ${y}H126`" stroke="#301f32" stroke-width="12" />
        <path d="M-168-21H126V21H-168Z" fill="#635471" stroke="#bfa4a3" />
        <path v-for="n in 7" :key="n" :d="`M${-168 + n * 42} -105v210`" opacity=".7" />
        <path d="M-168-63H0M-168 63H0" opacity=".7" />
        <path d="M126-105H168V105H126Z" fill="#135664" stroke="#6accbf" />
        <path
          d="M139-98V-47M155-76V-60M149-21V20M135 11V25M156 49V98M140 64V81"
          stroke="#77e5db"
          stroke-width="2.5"
        />
        <path d="M-119 0H100" stroke="#ffe0a6" stroke-width="3" stroke-dasharray="4 9" />
        <path
          :d="returning || progress === 1 ? 'M-104-9L-117 0L-104 9' : 'M87-9L100 0L87 9'"
          stroke="#ffe0a6"
          stroke-width="3"
        />
        <path d="M-10-60H10V60H-10Z" fill="#393049" stroke="#ffce8c" />
      </g>
    </g>
    <!-- The wheat barrel marks the indoor end of the round trip. -->
    <g transform="translate(-199 -23)" stroke="#e6ac73" stroke-width="1.3">
      <ellipse rx="30" ry="12" fill="#111229" stroke="none" opacity=".6" />
      <path d="M-23-55Q-29-28-23-4Q0 13 23-4Q29-28 23-55Z" :fill="'url(#' + id + '-oak)'" />
      <path d="M-14-48Q-17-25-14 0M0-46V4M14-48Q17-25 14 0" stroke="#592f39" />
      <path d="M-25-44Q0-27 25-44V-37Q0-20-25-37ZM-25-19Q0-2 25-19V-12Q0 5-25-12Z" fill="#333052" />
      <ellipse cy="-55" rx="23" ry="9" fill="#573448" />
      <ellipse cy="-55" rx="18" ry="6" fill="#bc7651" />
      <path d="M-14-58L0-49M-5-61L10-50M6-60L17-54" stroke="#6e4143" />
      <path d="M-6-23L0-29L6-23L0-17Z" fill="#ffda87" />
    </g>
    <use
      v-for="v in [-84, -45]"
      :key="v"
      :href="'#' + id + '-row'"
      :transform="`translate(${-v} ${v * 0.46})`"
    />

    <use :href="'#' + id + '-jamb'" transform="translate(54 -25)" />
    <g class="oak" :transform="hinge" stroke="#f0bc78">
      <rect x="-90" y="-141" width="90" height="140" :fill="'url(#' + id + '-oak)'" />
      <path d="M-75-140V-2M-60-140V-2M-45-140V-2M-30-140V-2M-15-140V-2" stroke="#542f38" />
      <path d="M-82-114V-62M-67-53V-28M-51-43V-58M-24-124V-84M-7-74V-30" opacity=".6" />
      <path
        d="M-89-138H-2V-128H-89ZM-89-14H-2V-4H-89ZM-86-23L-14-119L-6-114L-78-18Z"
        fill="#94523c"
      />
      <path d="M-1-125H-37L-47-120L-37-115H-1ZM-1-27H-37L-47-22L-37-17H-1Z" fill="#27243b" />
      <path d="M-45-115L-23-90L-45-65L-67-90Z" fill="#0a2737" stroke-width="3" />
      <path
        d="M-45-109Q-44-91-29-90Q-44-89-45-71Q-46-89-61-90Q-46-91-45-109"
        fill="#89f8e1"
        stroke="none"
      />
      <circle cx="-77" cy="-63" r="6" fill="#342033" />
      <circle cx="-77" cy="-57" r="6" stroke-width="3" />
    </g>

    <!-- Reeve passes behind the near jamb and in front of the open door. -->
    <g class="reeve" :transform="`translate(${x} ${x * 0.46})`">
      <ellipse cy="1" rx="33" ry="11" fill="#101329" opacity=".7" stroke="none" />
      <g :transform="returning ? 'scale(-1 1)' : undefined">
        <g
          v-for="side in [1, -1]"
          :key="side"
          :transform="`translate(${side * (10 + stride * 11)} ${side * (-5 + stride * 5) - Math.max(0, side * stride) * 7})`"
        >
          <path d="M-5-28V-6H6V-28" fill="#2f2c4d" stroke="#ddbc88" />
          <path d="M-9-10H7L12-5V0H-9Z" fill="#826053" stroke="#ffda97" />
        </g>
        <g :transform="`translate(0 ${-Math.abs(stride) * 3})`">
          <path d="M14-46L28-31L35-35" stroke="#f4bc70" stroke-width="8" />
          <path d="M-28-50L-9-54L-8-19L-27-24Z" fill="#784243" stroke="#edbc82" />
          <rect
            x="-16"
            y="-53"
            width="35"
            height="33"
            rx="8"
            fill="#254458"
            stroke="#ffd396"
            stroke-width="2"
          />
          <circle cx="8" cy="-33" r="6" fill="#152938" stroke="#ecc684" />
          <circle cx="8" cy="-33" r="3" fill="#72efdc" stroke="none" />
          <g :transform="`rotate(${stride * 27} -16 -42)`" stroke="#ffd396">
            <rect x="-24" y="-43" width="14" height="24" rx="6" fill="#534364" />
            <circle cx="-17" cy="-41" r="8" :fill="'url(#' + id + '-brass)'" />
            <path d="M-20-25L-25-18L-22-13M-15-25L-10-18L-12-13" fill="none" stroke-width="3" />
          </g>
          <path d="M-4-84L-11-101" stroke="#ffd396" stroke-width="3" />
          <circle cx="-11" cy="-102" r="5" fill="#7bffdf" stroke="#c8fff0" />
          <rect
            x="-31"
            y="-88"
            width="61"
            height="41"
            rx="13"
            :fill="'url(#' + id + '-brass)'"
            stroke="#ffdf9d"
            stroke-width="2"
          />
          <rect
            x="-16"
            y="-81"
            width="49"
            height="30"
            rx="11"
            fill="#0b1b30"
            stroke="#ffe4a3"
            stroke-width="2"
          />
          <path d="M2-69V-62M21-69V-62" stroke="#78ffea" stroke-width="5" />
          <circle cx="-27" cy="-65" r="7" fill="#56405c" stroke="#ffe0a6" />
          <circle cx="-27" cy="-65" r="3" fill="#ffdc92" stroke="none" />
        </g>
      </g>
    </g>
    <use :href="'#' + id + '-jamb'" transform="translate(-54 25)" />
    <g stroke="#efc085">
      <path d="M-69-126L51-181L69-173L-51-118Z" fill="#8d7794" />
      <path d="M-69-126L-51-118V-102L-69-110Z" fill="#312341" />
      <path d="M-51-118L69-173V-157L-51-102Z" fill="#584359" />
      <path d="M-42-114L60-161" stroke-dasharray="2 5" stroke-width="4" />
      <path d="M-11-145L9-179L29-163L9-130Z" fill="#363250" />
      <path d="M1-151L9-167L17-158L9-142Z" fill="#77e5db" />
    </g>
    <use
      v-for="v in [45, 84]"
      :key="v"
      :href="'#' + id + '-row'"
      :transform="`translate(${-v} ${v * 0.46})`"
    />
  </g>
</template>
