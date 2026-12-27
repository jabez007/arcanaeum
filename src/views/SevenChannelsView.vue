<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import ConungeonCell from "@/components/ConungeonCell.vue";
import ManaTablet from "@/components/ManaTablet.vue";
import { allLit, carve, follow, lift, touch, type Stone } from "@/conungeon/channels";

const tablet = reactive(carve());
const freed = ref(false);
const missed = ref("");
const dark = computed(() => tablet.channels.filter((channel) => !channel.lit).length);
const status = computed(() => {
  if (missed.value) return missed.value;
  const count = dark.value === 1 ? "One channel is" : `${dark.value} channels are`;
  if (!tablet.hand) {
    return dark.value === 7
      ? "Choose a stone to rest your hand on."
      : `${count} still dark. Choose a stone to start from.`;
  }
  return `Your hand is on the ${tablet.hand} stone. ${count} still dark.`;
});

function choose(stone: Stone) {
  if (freed.value) return;
  missed.value =
    tablet.hand && tablet.hand !== stone
      ? `Your hand is on the ${tablet.hand} stone. Follow a channel to move it.`
      : "";
  touch(tablet, stone);
}
function travel(index: number) {
  if (freed.value) return;
  if (follow(tablet, index)) missed.value = "";
  else if (tablet.hand) missed.value = `That channel doesn't meet the ${tablet.hand} stone.`;
  else missed.value = "Rest your hand on a stone first.";
  freed.value = allLit(tablet);
}
function liftHand() {
  missed.value = "";
  lift(tablet);
}
function startOver() {
  missed.value = "";
  Object.assign(tablet, carve());
}
</script>
<template>
  <ConungeonCell
    lock="channels"
    title="Seven Channels"
    :status="status"
    :freed="freed"
    :hint-count="4"
  >
    <template #story>
      <p>
        A healer from the Spire found this tablet while gathering herbs in the mountains. Rest your
        hand on a stone, then follow the channels to the others. Mana fills each channel you cross.
      </p>
      <p>To leave, fill all seven. Cross a full channel and it drains again.</p>
    </template>

    <ManaTablet :tablet="tablet" :finished="freed" @touch="choose" @follow="travel" />
    <div v-if="!freed" class="controls">
      <button type="button" @click="startOver">Drain it and start over</button>
      <!-- The disabled attribute is the lock. Visitors delete it in the element inspector. -->
      <button type="button" disabled aria-describedby="lift-note" @click="liftHand">
        Lift your hand
      </button>
      <small id="lift-note">By order of the Archons</small>
    </div>

    <template #lesson>
      <p>
        You lifted your hand when the Archons said you couldn't. They wrote that order on a page in
        your own browser, and you rubbed it out.
      </p>
    </template>

    <template #hints="{ shown }">
      <li>
        Count the channels at each stone. Passing through a stone uses two, one in and one out. A
        stone with an odd number has to be where your path starts or stops. All four are odd, so one
        path can never fill the tablet.
      </li>
      <li v-if="shown > 1">
        Two paths would be enough, if you could lift your hand between them. There's a button for
        that. The Archons switched it off, but only on this page, and your browser lets you edit any
        page you're looking at.
      </li>
      <li v-if="shown > 2">
        Right-click <b>Lift your hand</b> and choose Inspect. Your browser highlights the button's
        HTML. Double-click the word <code>disabled</code>, delete it and press <kbd>Enter</kbd>.
        <p>
          To use only the keyboard, press <kbd>F12</kbd> and open the Elements tab, or Inspector in
          Firefox. Press <kbd>Ctrl</kbd> <kbd>F</kbd>, or <kbd>⌘</kbd> <kbd>F</kbd> on a Mac. Search
          for <code>button[disabled]</code> and press <kbd>Enter</kbd>.
        </p>
        <p>
          In Chrome or Edge, press <kbd>Shift</kbd> <kbd>Tab</kbd>, then <kbd>Enter</kbd> twice.
          Press <kbd>Tab</kbd> until you reach <code>disabled</code>.
        </p>
        <p>
          In Firefox, press <kbd>Tab</kbd> until you reach the HTML, then <kbd>Enter</kbd>. Press
          <kbd>Tab</kbd> until you reach <code>disabled</code>, then <kbd>Enter</kbd> to edit it.
        </p>
        <p>In either one, press <kbd>Delete</kbd>, then <kbd>Enter</kbd>.</p>
      </li>
      <li v-if="shown > 3">
        Drain the tablet and rest your hand on North. Take both channels to West and back, then both
        to East and back. Go down the middle to South, then up to West. Lift your hand, rest it on
        East and follow the last channel to South.
      </li>
    </template>
  </ConungeonCell>
</template>
<style scoped>
li p {
  margin-top: 0.5rem;
}
.controls {
  display: grid;
  grid-template-columns: repeat(2, max-content);
  justify-content: center;
  gap: 0.35rem 1rem;
  margin-top: 1.25rem;
}
button {
  font: inherit;
  color: var(--arcanaeum-mint);
  background: none;
  border: 1px solid #6d7192;
  border-radius: 0.5rem;
  padding: 0.55rem 1rem;
  cursor: pointer;
}
button:hover:enabled {
  color: var(--arcanaeum-text);
  border-color: currentColor;
}
button:disabled {
  color: #9a9dbb;
  border-style: dashed;
  cursor: not-allowed;
}
button:disabled + small {
  visibility: visible;
}
small {
  grid-column: 2;
  max-width: 11rem;
  font-size: 0.8rem;
  line-height: 1.4;
  text-align: center;
  visibility: hidden;
}
b {
  font-weight: 600;
  color: var(--arcanaeum-text);
}
@media (max-width: 400px) {
  .controls {
    grid-template-columns: 1fr;
  }
  small {
    grid-column: 1;
    max-width: none;
  }
}
</style>
