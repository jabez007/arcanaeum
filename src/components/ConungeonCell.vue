<script setup lang="ts">
import { computed, ref } from "vue";
import { cells, usePardon, type Lock } from "@/conungeon/use-pardon";

const props = defineProps<{
  lock: Lock;
  title: string;
  status: string;
  freed: boolean;
  hintCount: number;
}>();

const { opened, pardoned } = usePardon();
const cell = computed(() => cells.find(({ lock }) => lock === props.lock)!);
const hintsShown = ref(0);
</script>
<template>
  <div class="cell">
    <nav aria-label="Conungeon cells">
      <RouterLink v-for="{ lock: id, name, path } in cells" :key="id" :to="path">
        {{ name }}<span v-if="opened.includes(id)" role="img" aria-label="solved"> ✓</span>
      </RouterLink>
    </nav>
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

    <section class="puzzle" :aria-label="cell.name">
      <slot />
      <div class="outcome" role="status">
        <template v-if="freed">
          <h2>The door is open</h2>
          <slot name="lesson" />
          <p>
            Someone scratched a watchword beside the door: <strong>{{ cell.watchword }}</strong
            >. Open the Spellbook at the top of the page and say it.
          </p>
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
  grid-template-rows: auto auto 1fr;
  gap: 2rem clamp(2rem, 5vw, 5rem);
  color: var(--arcanaeum-muted);
}
.puzzle {
  grid-area: 2 / 2 / 4 / 3;
}
nav {
  grid-column: 1 / -1;
  display: flex;
  align-items: end;
  gap: clamp(0.75rem, 3vw, 1.75rem);
  line-height: 1.35;
  border-bottom: 1px solid var(--archive-rule);
}
nav a {
  color: var(--arcanaeum-mint);
  padding: 0.45rem 0 0.7rem;
}
nav a:hover {
  background: none;
  color: var(--arcanaeum-text);
}
nav a[aria-current="page"] {
  color: var(--arcanaeum-brass);
  box-shadow: inset 0 -2px currentColor;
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
  .cell > section {
    margin-top: 2rem;
  }
}
</style>
