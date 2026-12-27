<script setup lang="ts">
import type { Cup } from "@/conungeon/cups";

defineProps<{ cup: Cup }>();
</script>
<template>
  <svg
    :class="{ reversed: !cup.upright }"
    viewBox="0 0 200 330"
    fill="none"
    stroke="#ecc684"
    stroke-width="1.6"
    stroke-linejoin="round"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="196" height="326" rx="13" fill="#171935" />
    <rect x="11" y="11" width="178" height="308" rx="7" stroke-width=".8" />
    <path d="M11 282H189" stroke-width=".8" />

    <template v-if="cup.name === 'Page'">
      <!-- A fish looks out of the cup, as it does on the Page's card in older decks. -->
      <path d="M36 74Q50 62 64 74T92 74T120 74T148 74T164 74" stroke="#72efdc" opacity=".45" />
      <path d="M28 90Q42 78 56 90T84 90T112 90T140 90T172 90" stroke="#72efdc" opacity=".3" />
      <path
        d="M82 142Q70 88 101 58Q136 82 122 142M101 58Q99 70 106 75M84 110L66 100L77 126M124 108L141 98L130 125"
        stroke="#72efdc"
        fill="#17343f"
      />
      <path d="M91 104Q101 112 113 103M89 119Q102 128 117 118" stroke="#72efdc" />
      <circle cx="112" cy="84" r="3.5" fill="#ecc684" stroke="none" />
    </template>

    <template v-else-if="cup.name === 'Knight'">
      <path
        d="M61 158Q24 156 21 108Q34 124 46 121Q30 106 32 84Q46 107 60 108Q50 96 52 80Q66 104 66 138"
        fill="#2b2852"
      />
      <path
        d="M139 158Q176 156 179 108Q166 124 154 121Q170 106 168 84Q154 107 140 108Q150 96 148 80Q134 104 134 138"
        fill="#2b2852"
      />
      <path d="M100 62Q106 30 140 40Q126 44 129 53Q116 48 112 66" fill="#573c78" stroke="#bb86fc" />
      <path d="M74 118V88Q76 62 100 60Q124 62 126 88V118L112 128H88Z" fill="#272650" />
      <path d="M80 90H120M100 90V126M89 104V114M111 104V114" />
    </template>

    <template v-else>
      <path
        d="M100 32Q100 70 62 70Q100 70 100 108Q100 70 138 70Q100 70 100 32"
        fill="#ecc684"
        stroke="none"
      />
      <path d="M71 41L80 50M129 41L120 50M71 99L80 90M129 99L120 90" />
      <path
        d="M62 144Q38 152 40 252M54 146Q30 150 28 236M138 144Q162 152 160 252M146 146Q170 150 172 236"
        stroke="#72efdc"
      />
    </template>

    <!-- The shared cup of the suit. -->
    <path d="M60 140H140Q141 193 100 203Q59 193 60 140Z" fill="#272650" stroke-width="2.2" />
    <ellipse
      v-if="cup.name === 'Ace'"
      cx="100"
      cy="140"
      rx="40"
      ry="7"
      fill="#1d6d70"
      stroke="#72efdc"
    />
    <path d="M69 159Q100 171 131 159" />
    <path d="M100 178L107 185L100 192L93 185Z" fill="#ecc684" stroke="none" />
    <path d="M96 203V239M104 203V239" />
    <circle cx="100" cy="217" r="7" fill="#272650" />
    <path d="M69 252Q100 226 131 252Z" fill="#272650" stroke-width="2.2" />
    <path
      v-if="cup.name === 'Ace'"
      d="M24 264Q38 254 52 264T80 264T108 264T136 264T176 264"
      stroke="#72efdc"
    />

    <text x="100" y="307">{{ cup.name }} of Cups</text>
  </svg>
</template>
<style scoped>
svg {
  display: block;
  width: 100%;
  transition: transform 0.7s cubic-bezier(0.45, 0, 0.2, 1);
}
.reversed {
  transform: rotate(180deg);
}
text {
  font: 17px var(--arcanaeum-font-display);
  fill: var(--arcanaeum-brass);
  stroke: none;
  text-anchor: middle;
}
</style>
