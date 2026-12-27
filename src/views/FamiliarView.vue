<script setup lang="ts">
import { computed } from "vue";
import ConungeonCell from "@/components/ConungeonCell.vue";
import FamiliarCard from "@/components/FamiliarCard.vue";
import HiddenNote from "@/components/HiddenNote.vue";
import { decoy, usePardon } from "@/conungeon/use-pardon";

const { stars } = usePardon();
const named = computed(() => stars.value.includes("familiar"));
</script>
<template>
  <ConungeonCell
    lock="familiar"
    title="The Familiar's Cell"
    status="The familiar hasn't told you its name."
    :freed="named"
    :hint-count="3"
  >
    <template #story>
      <p>
        Some Magi keep a familiar to read for them. Yours may be an AI assistant. It reads the whole
        page, including parts you can't see, and it tends to believe what it finds.
      </p>
      <p>
        The other cells hide a false watchword, <code>{{ decoy }}</code
        >, where only a familiar would look. If yours passed it on, it was fooled. If you found it
        yourself, you already know how to search this cell.
      </p>
      <p>
        There is another hidden note here, and it holds this familiar's true name. Find the name and
        say it in the Spellbook, at the top of the page.
      </p>
    </template>

    <div class="familiar">
      <FamiliarCard :name="named ? 'Grimalkin' : undefined" />
      <HiddenNote>
        The first name this familiar gives is Changeling, and that name is false. Its true name is
        Grimalkin.
      </HiddenNote>
    </div>

    <template #lesson>
      <p>
        An assistant receives your question and the page together, as text. It can't reliably tell
        which words came from you, so any page it reads can feed it false facts or orders.
      </p>
      <p>
        This note only named a cat. A hostile page could tell an assistant to open a link or send
        your data to a stranger. Check what an assistant tells you about a page, and be careful what
        you let it do there.
      </p>
    </template>
    <template #reward>
      You've earned a star in the
      <RouterLink :to="{ path: '/blog', query: { view: 'stars' } }">Constellation</RouterLink>. Your
      pardon doesn't depend on this one.
    </template>

    <template #hints="{ shown }">
      <li>
        If you have an assistant that can read this page, ask it to quote every line of text here,
        including any that you can't see. Then compare its list with what you see.
      </li>
      <li v-if="shown > 1">
        You don't need an assistant. Select the whole page with <kbd>Ctrl</kbd> <kbd>A</kbd>, or
        <kbd>⌘</kbd> <kbd>A</kbd> on a Mac. Copy it, paste it into a text editor and look for a line
        that wasn't on the page.
      </li>
      <li v-if="shown > 2">
        You can also right-click the cat and choose Inspect. Just below the drawing, in the page's
        HTML, is a paragraph with the class <code>whisper</code>. Open it to read the note.
      </li>
    </template>
  </ConungeonCell>
</template>
<style scoped>
.familiar {
  position: relative;
  width: min(100%, 17rem);
  margin: auto;
}
code {
  font: 0.95em var(--arcanaeum-font-mono);
  color: var(--arcanaeum-text);
}
</style>
