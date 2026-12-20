<script setup lang="ts">
import type { Investigation } from "@/blog/investigations";
defineProps<{ item?: Investigation }>();
</script>
<template>
  <svg
    aria-hidden="true"
    viewBox="0 0 28 28"
    width="26"
    height="26"
    stroke="currentColor"
    fill="none"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="item?.glyph ?? 'M6 3H22V25H6ZM10 3V25M13 10H19M13 15H17'" />
  </svg>
</template>
