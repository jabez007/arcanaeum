<script setup lang="ts">
import { ref } from "vue";

defineProps<{ count: number }>();
const shown = ref(0);
</script>
<template>
  <section class="hints" aria-label="Hints">
    <ol v-if="shown" aria-live="polite">
      <slot :shown="shown" />
    </ol>
    <button v-if="shown < count" type="button" @click="shown += 1">
      {{ shown ? "Ask for another hint" : "Ask the cartographer for a hint" }}
    </button>
  </section>
</template>
<style scoped>
ol {
  padding-left: 1.3rem;
  margin-bottom: 1rem;
}
ol :deep(li) {
  max-width: 33rem;
  margin-bottom: 0.8rem;
  overflow-wrap: anywhere;
}
ol :deep(:is(kbd, code)) {
  font: 0.9em var(--arcanaeum-font-mono);
  /* Without this the font draws => as one arrow, which nobody can type. */
  font-variant-ligatures: none;
  color: var(--arcanaeum-text);
}
ol :deep(.spell) {
  display: block;
  width: fit-content;
  max-width: 100%;
  margin-top: 0.5rem;
  padding: 0.4rem 0.7rem;
  border: 1px solid var(--archive-rule);
  border-radius: 0.4rem;
  color: var(--arcanaeum-mint);
}
button {
  font: inherit;
  color: var(--arcanaeum-mint);
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.4rem 0;
  border-bottom: 1px dotted;
}
button:hover {
  color: var(--arcanaeum-brass);
}
</style>
