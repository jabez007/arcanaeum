<script setup lang="ts">
import ArcaneIcon from "./icons/ArcaneIcon.vue";
import { RouterLink, type RouteLocationRaw } from "vue-router";
defineProps<{
  title: string;
  description: string;
  icon: "cipher" | "pepper" | "aegis" | "gaol";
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
@keyframes trace {
  from {
    stroke-dasharray: 0 160;
    transform: rotate(-12deg);
    opacity: 0.6;
  }
  to {
    stroke-dasharray: 160 160;
    transform: rotate(0);
    opacity: 1;
  }
}
.project:is(:hover, :focus-visible) :deep(path) {
  animation: trace 0.75s ease-out;
  transform-origin: center;
}
.project:is(:hover, :focus-visible) svg {
  filter: drop-shadow(0 0 6px #ecc68480);
}
.project:hover,
.project:focus-visible {
  background: none;
  color: var(--arcanaeum-mint);
}
</style>
