<script setup lang="ts">
import { ref } from "vue";
import { usePardon } from "@/conungeon/use-pardon";

defineProps<{
  title: string;
  puzzle: string;
  status: string;
  freed: boolean;
  hintCount: number;
}>();

const { pardoned } = usePardon();
const hintsShown = ref(0);
</script>
<template>
  <div class="cell">
    <section class="story">
      <h1>{{ title }}</h1>
      <slot name="story" />
      <p v-if="pardoned" class="aside">
        You've already been let out once.
        <RouterLink to="/conungeon/pardon">Read your pardon</RouterLink>
      </p>
      <p v-else class="aside">
        You'll need a computer for this one. Phones don't carry the right tools.
      </p>
    </section>

    <section class="puzzle" :aria-label="puzzle">
      <slot />
      <div class="outcome" role="status">
        <template v-if="freed">
          <h2>The door is open</h2>
          <slot name="lesson" />
        </template>
        <p v-else>{{ status }}</p>
      </div>
    </section>

    <section v-if="!freed" class="hints" aria-label="Hints">
      <ol v-if="hintsShown" aria-live="polite">
        <slot name="hints" :shown="hintsShown" />
      </ol>
      <button v-if="hintsShown < hintCount" type="button" @click="hintsShown += 1">
        {{ hintsShown ? "Ask for another hint" : "Ask the cartographer for a hint" }}
      </button>
    </section>
  </div>
</template>
<style scoped>
.cell {
  width: min(88%, 1190px);
  margin: clamp(1.5rem, 5vh, 3.5rem) auto 5rem;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  grid-template-rows: auto 1fr;
  gap: 2rem clamp(2rem, 5vw, 5rem);
  color: var(--arcanaeum-muted);
}
.puzzle {
  grid-area: 1 / 2 / 3 / 3;
}
h1 {
  font: clamp(2rem, 3.6vw, 3.2rem) / 1.2 var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
  text-wrap: balance;
}
.story :deep(p) {
  max-width: 34rem;
  margin-top: 1.1rem;
  font-size: 1.1rem;
}
.story .aside {
  font-size: 0.94rem;
}
.aside a {
  color: var(--arcanaeum-mint);
  padding: 0;
}
.outcome {
  margin-top: 1.25rem;
  min-height: 3lh;
  text-align: center;
}
.outcome :deep(p) {
  max-width: 34rem;
  margin: 0.4rem auto 0;
}
.outcome h2 {
  font: 1.6rem var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
}
.outcome :deep(strong) {
  font: 1.25em var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
}
.hints ol {
  padding-left: 1.3rem;
  margin-bottom: 1rem;
}
.hints :deep(li) {
  max-width: 33rem;
  margin-bottom: 0.8rem;
  overflow-wrap: anywhere;
}
.hints :deep(:is(kbd, code)) {
  font: 0.9em var(--arcanaeum-font-mono);
  color: var(--arcanaeum-text);
}
.hints :deep(.spell) {
  display: block;
  width: fit-content;
  max-width: 100%;
  margin-top: 0.5rem;
  padding: 0.4rem 0.7rem;
  border: 1px solid var(--archive-rule);
  border-radius: 0.4rem;
  color: var(--arcanaeum-mint);
}
.hints button {
  font: inherit;
  color: var(--arcanaeum-mint);
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.4rem 0;
  border-bottom: 1px dotted;
}
.hints button:hover {
  color: var(--arcanaeum-brass);
}
@media (max-width: 850px) {
  .cell {
    display: block;
  }
  .cell > section + section {
    margin-top: 2rem;
  }
}
</style>
