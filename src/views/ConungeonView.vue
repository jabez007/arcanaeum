<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import ConungeonCell from "@/components/ConungeonCell.vue";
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

const { watchwords } = usePardon();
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
  <ConungeonCell
    title="You've been sentenced to the Conungeon"
    puzzle="Three of Cups"
    :status="status"
    :freed="freed"
    :hint-count="3"
  >
    <template #story>
      <p>
        The Archons keep their most stubborn puzzles down here. To leave, turn all three cups
        upright. The cards are joined, so the table only turns them two at a time.
      </p>
      <p>
        Every prisoner so far has called it impossible. The Archons only ask that you get out. They
        never said how.
      </p>
    </template>

    <ol class="spread" :class="{ freed }">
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

    <template #lesson>
      <p>
        You turned a card without asking the table. The rule was only ever in the table, and the
        cards were in your hands the whole time.
      </p>
      <p>
        There's a watchword on the back of the last card: <strong>{{ watchwords.cups }}</strong
        >. Open the Spellbook at the top of the page and say it.
      </p>
    </template>

    <template #hints="{ shown }">
      <li>
        Count the reversed cards before and after each turn. You will always find one or three,
        never none. No fair move ends this, so stop looking for one.
      </li>
      <li v-if="shown > 1">
        Only the table insists on two cards at a time. Your browser is holding the same cards, and
        it will let you talk to them. Press <kbd>F12</kbd>, or right-click the page and choose
        Inspect. Then open the Console tab.
      </li>
      <li v-if="shown > 2">
        Type <code>conungeon.cards</code> in the console and press <kbd>Enter</kbd> to see all
        three. They are numbered from 0. To turn a reversed card alone, enter
        <code class="spell">conungeon.cards[{{ reversedIndex }}].upright = true</code>
      </li>
    </template>
  </ConungeonCell>
</template>
<style scoped>
.spread {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: clamp(0.6rem, 2vw, 1.5rem);
}
/* Share rows between the three cards so a wrapped heading cannot push one out of line. */
.spread li {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
  align-items: end;
  text-align: center;
}
h2 {
  font: clamp(1rem, 2vw, 1.3rem) var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
}
.spread p {
  align-self: start;
  font-size: clamp(0.82rem, 1.5vw, 0.95rem);
  line-height: 1.45;
  min-height: 3lh;
  text-wrap: balance;
}
button {
  display: block;
  width: 100%;
  margin: 0.6rem 0 0.9rem;
  background: none;
  border: none;
  border-radius: 6.5% / 4%;
  cursor: pointer;
  transition:
    transform 0.25s,
    box-shadow 0.25s;
}
button:hover {
  box-shadow: 0 0 0 1px var(--arcanaeum-brass);
}
button[aria-pressed="true"] {
  transform: translateY(-10px);
  box-shadow:
    0 0 0 2px var(--arcanaeum-mint),
    0 18px 30px #0008;
}
.freed button {
  cursor: default;
  box-shadow: 0 0 34px #ecc68455;
}
</style>
