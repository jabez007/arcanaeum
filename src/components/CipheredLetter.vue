<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import ConungeonHints from "@/components/ConungeonHints.vue";
import { pardon, read, sealed } from "@/conungeon/letter";
import { useLedger } from "@/conungeon/use-ledger";
import { cells } from "@/conungeon/use-pardon";

const emit = defineEmits<{ deciphered: [] }>();

const ledger = reactive({ letter: [...sealed] });
const characters = computed(() => read(ledger.letter));
const text = computed(() => characters.value.join(""));
const untouched = computed(() => text.value === sealed.join(""));
const status = computed(() => {
  if (untouched.value) return `The letter is ${sealed.length} numbers long.`;
  if (!characters.value.length) return "Your copy is blank. Take a fresh one and try again.";
  return "Your copy has changed, but it isn't the pardon yet.";
});
// Watch the copy itself, so any way of writing the answer in the console counts.
watch(text, (written) => {
  if (written === pardon) emit("deciphered");
});

useLedger(
  ledger,
  "Your copy of the letter is in conungeon.letter. Whatever you write there shows on the page.",
);
</script>
<template>
  <h1>The pardon is in cipher</h1>
  <p>
    All three seals are broken, but the letter inside is written in numbers. The scribe left a note
    in the margin:
  </p>
  <blockquote>
    Every character has a number. To each I added the number of one letter from the watchwords,
    taking the cells in order. When the watchwords ran out, I began them again.
  </blockquote>
  <p>
    Your watchwords are
    <template v-for="(cell, index) in cells" :key="cell.lock"
      >{{ index ? (index === cells.length - 1 ? " and " : ", ") : ""
      }}<strong>{{ cell.watchword }}</strong></template
    >. The gaoler's ledger holds a copy of the letter that you can write on.
  </p>
  <div class="letter" role="group" aria-label="Your copy of the letter">
    <template v-for="(character, index) in characters" :key="index"
      ><span :class="{ legible: character.length === 1 }">{{ character }}</span
      >{{ " " }}</template
    >
  </div>
  <p role="status">{{ status }}</p>
  <button v-if="!untouched" type="button" @click="ledger.letter = [...sealed]">
    Take a fresh copy
  </button>
  <ConungeonHints v-slot="{ shown }" :count="4">
    <li>
      Your browser keeps text as numbers too. Press <kbd>F12</kbd> and open the Console tab, then
      enter <code class="spell">"o".charCodeAt(0)</code> That is the number of the first letter in
      your first watchword. Take it away from the first number in the pardon.
    </li>
    <li v-if="shown > 1">
      You should have {{ pardon.charCodeAt(0) }}. To turn a number back into a character, enter
      <code class="spell">String.fromCharCode({{ pardon.charCodeAt(0) }})</code>
    </li>
    <li v-if="shown > 2">
      The computer can do the rest. First give it all three watchwords in order, as one word with no
      spaces. Put yours between the quotes:
      <code class="spell">conungeon.key = "firstsecondthird"</code>
    </li>
    <li v-if="shown > 3">
      Now take the key away from every number at once. The <code>%</code> goes back to the start of
      the key when it runs out. Enter this one time only, because a second time takes the key away
      again.
      <code class="spell"
        >conungeon.letter = conungeon.letter.map((number, i) => number - conungeon.key.charCodeAt(i
        % conungeon.key.length))</code
      >
    </li>
  </ConungeonHints>
</template>
<style scoped>
blockquote {
  margin-top: 1rem;
  padding-left: 1.1rem;
  border-left: 2px solid var(--arcanaeum-brass);
  color: var(--arcanaeum-text);
  font-style: italic;
}
strong {
  /* Visitors type these, and the display font's g is hard to recognize. */
  font: 0.95em var(--arcanaeum-font-mono);
  color: var(--arcanaeum-text);
}
.letter {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(2.1rem, 1fr));
  margin-top: 1.5rem;
  padding: 0.8rem 0;
  border-block: 1px solid var(--archive-rule);
  text-align: center;
  font: 0.86rem/1.9 var(--arcanaeum-font-mono);
}
.legible {
  font-size: 1.15rem;
  line-height: 1.42;
  color: var(--arcanaeum-brass);
}
button {
  font: inherit;
  color: var(--arcanaeum-mint);
  background: none;
  border: none;
  border-bottom: 1px dotted;
  cursor: pointer;
  padding: 0.4rem 0;
}
button:hover {
  color: var(--arcanaeum-brass);
}
.hints {
  margin-top: 1.5rem;
}
</style>
