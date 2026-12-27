<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import ConungeonCell from "@/components/ConungeonCell.vue";
import StoneTablet from "@/components/StoneTablet.vue";
import { misplaced, parseBoard, slide, start, type Board } from "@/conungeon/stones";

// Visitors look for this name in their browser's storage, and the third hint spells it out.
const storageKey = "arcanaeum.conungeon.stones";

const board = ref<Board>(start);
const remembered = ref(true);
const note = ref("");
const freed = computed(() => misplaced(board.value) === 0);
const status = computed(() => {
  if (!remembered.value) {
    return "Your browser won't let the tablet remember anything, so this lock can't open. Allow this site to save data, then reload.";
  }
  const gap = board.value.indexOf(0);
  // Screen reader users would otherwise have to work out the gap from the other 15 positions.
  const place = `The gap is in row ${Math.floor(gap / 4) + 1}, column ${(gap % 4) + 1}.`;
  return `${note.value || `${misplaced(board.value)} stones are out of place.`} ${place}`;
});

function set(next: Board) {
  board.value = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    remembered.value = true;
  } catch {
    remembered.value = false;
  }
}
function recall() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(storageKey);
  } catch {
    // set() reports storage that cannot be used.
  }
  const next = saved === null ? start : parseBoard(saved);
  note.value = next
    ? ""
    : "The tablet couldn't read what it had saved, so the stones went back. It needs every number from 0 to 15, once each.";
  set(next ?? start);
}
function move(stone: number) {
  if (freed.value) return;
  const next = slide(board.value, stone);
  note.value = next ? "" : `Stone ${stone} is boxed in. Slide one that touches the gap.`;
  if (next) set(next);
}
function putBack() {
  note.value = "";
  set(start);
}
function changedElsewhere(event: StorageEvent) {
  if (event.key === storageKey || event.key === null) recall();
}

recall();
onMounted(() => window.addEventListener("storage", changedElsewhere));
onUnmounted(() => window.removeEventListener("storage", changedElsewhere));
</script>
<template>
  <ConungeonCell
    lock="stones"
    title="Fifteen Stones"
    :status="status"
    :freed="freed"
    :hint-count="4"
  >
    <template #story>
      <p>
        The Magi dug this tablet out of the mountain. Its stones slide, but nobody has managed to
        lift one off. To leave, put all fifteen in order and mend the carving.
      </p>
      <p>
        They worked at it for a year, and the last two stones always ended up the wrong way round.
        The tablet remembers how you leave it, even when you go away and come back.
      </p>
    </template>

    <StoneTablet :board="board" :finished="freed" @slide="move" />
    <button type="button" class="reset" @click="putBack">Put the stones back</button>

    <template #lesson>
      <p>
        You never lifted a stone. You changed the tablet's memory of where they were, and it
        believed you.
      </p>
    </template>

    <template #hints="{ shown }">
      <li>
        Each slide swaps one stone with the gap. Bringing the gap back to its corner always takes an
        even number of swaps. Exchanging 14 and 15 takes one, which is odd. Sliding will never do
        it.
      </li>
      <li v-if="shown > 1">
        Slide a stone, then reload the page. The stone stays where you left it, because the tablet
        keeps a note of the arrangement in your browser. You can read that note, and you can rewrite
        it.
      </li>
      <li v-if="shown > 2">
        Press <kbd>F12</kbd> and open <b>Application</b> in Chrome or Edge, or <b>Storage</b> in
        Firefox. It may be behind the <b>»</b> menu. Under Local Storage, choose this site and find
        <code>{{ storageKey }}</code
        >. It lists the stones from left to right and top to bottom, with 0 for the gap.
      </li>
      <li v-if="shown > 3">
        Double-click the value and replace it with this line. Press <kbd>Enter</kbd>, then reload
        the page.
        <code class="spell">[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0]</code>
      </li>
    </template>
  </ConungeonCell>
</template>
<style scoped>
.reset {
  display: block;
  margin: 2rem auto 0;
  padding: 0.55rem 1rem;
  font: inherit;
  color: var(--arcanaeum-mint);
  background: none;
  border: 1px solid #6d7192;
  border-radius: 0.5rem;
  cursor: pointer;
}
.reset:hover {
  color: var(--arcanaeum-text);
  border-color: currentColor;
}
b {
  font-weight: 600;
  color: var(--arcanaeum-text);
}
</style>
