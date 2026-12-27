<script setup lang="ts">
defineProps<{ broken?: boolean }>();
</script>
<template>
  <svg viewBox="-50 -50 100 100" aria-hidden="true" stroke-linejoin="round" :class="{ broken }">
    <path
      d="M0-46Q14-48 21-39Q34-40 38-28Q49-20 45-7Q50 8 41 17Q41 32 28 36Q19 48 5 44Q-9 50-19 40Q-34 40-37 27Q-49 18-44 4Q-49-11-39-20Q-37-35-23-37Q-14-48 0-46Z"
      fill="#7a3f9d"
      stroke="#bb86fc"
    />
    <circle r="31" fill="#643283" stroke="#bb86fc" />
    <path d="M0-26Q0 0-26 0Q0 0 0 26Q0 0 26 0Q0 0 0-26" fill="#ecc684" />
    <!-- The crack is the color of the paper behind the seal. -->
    <path
      v-if="broken"
      d="M12-52L3-27L12-9L-7 7L3 25L-9 52"
      fill="none"
      stroke="#171935"
      stroke-width="7"
    />
  </svg>
</template>
<style scoped>
svg {
  display: block;
  width: 92px;
}
.broken {
  opacity: 0.6;
}
</style>
