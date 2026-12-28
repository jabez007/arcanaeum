<script setup lang="ts">
defineProps<{ name?: string }>();
</script>
<template>
  <svg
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

    <circle cx="100" cy="112" r="72" stroke="#bb86fc" stroke-dasharray="1 7" opacity=".7" />
    <path d="M112 25A17 17 0 1 0 112 53A20 20 0 0 1 112 25Z" fill="#ecc684" stroke="none" />
    <path d="M40 48V60M34 54H46M162 66V76M157 71H167M30 150V158M26 154H34" stroke-width="1.1" />

    <path
      d="M134 248Q172 250 170 216Q168 190 150 196Q138 202 148 212"
      stroke="#bb86fc"
      stroke-width="2.2"
    />
    <path
      d="M76 152Q50 190 56 234Q58 258 78 260H122Q142 258 144 234Q150 190 124 152Z"
      fill="#272650"
      stroke-width="2.2"
    />
    <path d="M86 204V260M114 204V260M100 260V236" />
    <path
      d="M62 126Q58 92 66 72L86 90Q100 85 114 90L134 72Q142 92 138 126Q130 158 100 160Q70 158 62 126Z"
      fill="#272650"
      stroke-width="2.2"
    />
    <path d="M69 84L72 100L81 93M131 84L128 100L119 93" stroke="#bb86fc" />
    <path
      d="M73 122Q83 108 94 122Q83 132 73 122ZM127 122Q117 108 106 122Q117 132 127 122Z"
      fill="#1d6d70"
      stroke="#72efdc"
    />
    <path d="M83.5 115V128M116.5 115V128" stroke="#72efdc" stroke-width="2.4" />
    <path d="M96 136H104L100 141Z" fill="#ecc684" />
    <path d="M100 141V145Q94 151 89 146M100 145Q106 151 111 146" />
    <path d="M74 138L48 133M74 143L49 147M126 138L152 133M126 143L151 147" stroke-width=".9" />
    <path d="M75 157Q100 176 125 157" stroke="#bb86fc" stroke-width="3" />
    <circle cx="100" cy="177" r="9" :fill="name ? '#ecc684' : '#171935'" />

    <text x="100" y="307">{{ name ?? "?" }}</text>
  </svg>
</template>
<style scoped>
svg {
  display: block;
  width: 100%;
}
text {
  font: 17px var(--arcanaeum-font-display);
  fill: var(--arcanaeum-brass);
  stroke: none;
  text-anchor: middle;
}
</style>
