<script setup lang="ts">
import ArcaneIcon from "./icons/ArcaneIcon.vue";
import { RouterLink, type RouteLocationRaw } from "vue-router";
defineProps<{
  title: string;
  description: string;
  icon: "cipher" | "pepper" | "aegis";
  to: RouteLocationRaw;
}>();
</script>
<template>
  <component
    :is="typeof to === 'string' ? 'a' : RouterLink"
    v-bind="
      typeof to === 'string' ? { href: to, target: '_blank', rel: 'noopener noreferrer' } : { to }
    "
    class="project"
  >
    <ArcaneIcon :name="icon" aria-hidden="true" />
    <span
      >{{ title
      }}<template v-if="typeof to === 'string'">
        <span aria-label="opens in a new tab">↗</span></template
      ></span
    >
    <small>{{ description }}</small>
  </component>
</template>
<style scoped>
.project {
  display: grid;
  grid-template-columns: auto auto;
  column-gap: 16px;
  align-items: center;
  color: var(--arcanaeum-text);
  font-size: 1.16rem;
  padding: 0;
}
.project > span {
  font-weight: 600;
}
.project svg {
  grid-row: 1/3;
  color: var(--arcanaeum-brass);
}
small {
  grid-column: 2;
  font-size: 0.875rem;
  color: var(--arcanaeum-muted);
}
.project:hover,
.project:focus-visible {
  background: none;
  color: var(--arcanaeum-mint);
}
</style>
