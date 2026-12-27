<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import CupCard from "@/components/CupCard.vue";
import { allUpright, deal, turnPair } from "@/conungeon/cups";
import { usePardon } from "@/conungeon/use-pardon";

declare global {
  interface Window {
    conungeon?: { cards: ReturnType<typeof deal> };
  }
}

const places = [
  {
    title: "You",
    upright: "You ask who wrote the rules.",
    reversed: "You take the rules as written.",
  },
  {
    title: "Your path",
    upright: "The way out is open.",
    reversed: "You walk in circles, two steps at a time.",
  },
  {
    title: "Your potential",
    upright: "The cup overflows.",
    reversed: "The cup has spilled.",
  },
];

const { pardoned, watchwords } = usePardon();
const cards = reactive(deal());
const chosen = ref<number>();
const turned = ref(false);
const freed = ref(false);
const reversedCount = computed(() => cards.filter((card) => !card.upright).length);
const status = computed(() => {
  if (chosen.value !== undefined) return "Choose a second card. The two will turn together.";
  if (!turned.value) return "Choose two cards to turn.";
  return reversedCount.value === 1
    ? "One card is still reversed."
    : `${reversedCount.value} cards are reversed.`;
});

function choose(index: number) {
  if (freed.value) return;
  if (chosen.value === undefined) {
    chosen.value = index;
  } else {
    turnPair(cards, chosen.value, index);
    turned.value ||= chosen.value !== index;
    chosen.value = undefined;
  }
}

// Watch the cards, not the clicks, so a change made in the console counts.
watch(cards, () => {
  if (!allUpright(cards)) return;
  freed.value = true;
  chosen.value = undefined;
});

const hintsShown = ref(0);
const hintCount = 3;
const reversedIndex = computed(() => cards.findIndex((card) => !card.upright));

onMounted(() => {
  // Production builds hide component state from the console, so hand the cards over on purpose.
  window.conungeon = { cards };
  console.log(
    "%cYou found the gaoler's ledger.",
    "font: 1.4em Georgia, serif; color: #b98a3c",
    "\n\nThe cards on the table are in conungeon.cards. The table turns them in pairs.\nThis ledger does not have to.\n\nType commands here yourself. Never paste code you don't understand into a console.",
  );
  console.table(cards.map(({ name, upright }) => ({ card: `${name} of Cups`, upright })));
});
onUnmounted(() => {
  delete window.conungeon;
});
</script>
<template>
  <div class="conungeon">
    <section class="sentence">
      <h1>You've been sentenced to the Conungeon</h1>
      <p>
        The Archons keep their most stubborn puzzles down here. To leave, turn all three cups
        upright. The cards are joined, so the table only turns them two at a time.
      </p>
      <p>
        Every prisoner so far has called it impossible. The Archons only ask that you get out. They
        never said how.
      </p>
      <p v-if="pardoned" class="aside">
        You've already been let out once.
        <RouterLink to="/conungeon/pardon">Read your pardon</RouterLink>
      </p>
      <p v-else class="aside">
        You'll need a computer for this one. Phones don't carry the right tools.
      </p>
    </section>

    <section class="table" aria-label="Three of Cups">
      <ol :class="{ freed }">
        <li v-for="(card, index) in cards" :key="card.name">
          <h2>{{ places[index].title }}</h2>
          <button
            type="button"
            :aria-pressed="chosen === index"
            :aria-disabled="freed"
            :aria-label="`${card.name} of Cups, ${card.upright ? 'upright' : 'reversed'}`"
            @click="choose(index)"
          >
            <CupCard :cup="card" />
          </button>
          <p>{{ card.upright ? places[index].upright : places[index].reversed }}</p>
        </li>
      </ol>
      <div class="outcome" role="status">
        <template v-if="freed">
          <h2>The door is open</h2>
          <p>
            You turned a card without asking the table. The rule was only ever in the table, and the
            cards were in your hands the whole time.
          </p>
          <p>
            There's a watchword on the back of the last card: <strong>{{ watchwords.cups }}</strong
            >. Open the Spellbook at the top of the page and say it.
          </p>
        </template>
        <p v-else>{{ status }}</p>
      </div>
    </section>

    <section v-if="!freed" class="hints" aria-label="Hints">
      <ol v-if="hintsShown" aria-live="polite">
        <li>
          Count the reversed cards before and after each turn. You will always find one or three,
          never none. No fair move ends this, so stop looking for one.
        </li>
        <li v-if="hintsShown > 1">
          Only the table insists on two cards at a time. Your browser is holding the same cards, and
          it will let you talk to them. Press <kbd>F12</kbd>, or right-click the page and choose
          Inspect. Then open the Console tab.
        </li>
        <li v-if="hintsShown > 2">
          Type <code>conungeon.cards</code> in the console and press <kbd>Enter</kbd> to see all
          three. They are numbered from 0. To turn a reversed card alone, enter
          <code class="spell">conungeon.cards[{{ reversedIndex }}].upright = true</code>
        </li>
      </ol>
      <button v-if="hintsShown < hintCount" type="button" @click="hintsShown += 1">
        {{ hintsShown ? "Ask for another hint" : "Ask the cartographer for a hint" }}
      </button>
    </section>
  </div>
</template>
<style scoped>
.conungeon {
  width: min(88%, 1190px);
  margin: clamp(1.5rem, 5vh, 3.5rem) auto 5rem;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  grid-template-rows: auto 1fr;
  gap: 2rem clamp(2rem, 5vw, 5rem);
  color: var(--arcanaeum-muted);
}
.table {
  grid-area: 1 / 2 / 3 / 3;
}
h1 {
  font: clamp(2rem, 3.6vw, 3.2rem) / 1.2 var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
  text-wrap: balance;
}
.sentence p {
  max-width: 34rem;
  margin-top: 1.1rem;
  font-size: 1.1rem;
}
.sentence .aside {
  font-size: 0.94rem;
}
.aside a {
  color: var(--arcanaeum-mint);
  padding: 0;
}
strong {
  font: 1.25em var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
}
.table ol {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: clamp(0.6rem, 2vw, 1.5rem);
}
/* Share rows between the three cards so a wrapped heading cannot push one out of line. */
.table li {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
  align-items: end;
  text-align: center;
}
.table li p {
  align-self: start;
}
h2 {
  font: clamp(1rem, 2vw, 1.3rem) var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
}
.table li p {
  font-size: clamp(0.82rem, 1.5vw, 0.95rem);
  line-height: 1.45;
  min-height: 3lh;
  text-wrap: balance;
}
button {
  font: inherit;
  color: var(--arcanaeum-mint);
  background: none;
  border: none;
  cursor: pointer;
}
.table button {
  display: block;
  width: 100%;
  margin: 0.6rem 0 0.9rem;
  border-radius: 6.5% / 4%;
  transition:
    transform 0.25s,
    box-shadow 0.25s;
}
.table button:hover {
  box-shadow: 0 0 0 1px var(--arcanaeum-brass);
}
.table button[aria-pressed="true"] {
  transform: translateY(-10px);
  box-shadow:
    0 0 0 2px var(--arcanaeum-mint),
    0 18px 30px #0008;
}
.freed button {
  cursor: default;
  box-shadow: 0 0 34px #ecc68455;
}
.outcome {
  margin-top: 1.25rem;
  min-height: 3lh;
  text-align: center;
}
.outcome p {
  max-width: 34rem;
  margin: 0.4rem auto 0;
}
.outcome h2 {
  font-size: 1.6rem;
}
.hints ol {
  padding-left: 1.3rem;
  margin-bottom: 1rem;
}
.hints li {
  max-width: 33rem;
  margin-bottom: 0.8rem;
  overflow-wrap: anywhere;
}
kbd,
code {
  font: 0.9em var(--arcanaeum-font-mono);
  color: var(--arcanaeum-text);
}
.spell {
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
  padding: 0.4rem 0;
  border-bottom: 1px dotted;
}
.hints button:hover {
  color: var(--arcanaeum-brass);
}
@media (max-width: 850px) {
  .conungeon {
    display: block;
  }
  .conungeon > section + section {
    margin-top: 2rem;
  }
}
</style>
