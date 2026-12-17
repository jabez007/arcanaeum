<script setup lang="ts">
import { ref } from "vue";
import { getRecentPosts } from "@/blog/utils/blog-loader";
import { formatDate } from "@/blog/utils/date";
import { useReadingHistory } from "@/blog/composables/use-reading-history";
import { investigationFor } from "@/blog/investigations";
import SubjectGlyph from "./SubjectGlyph.vue";

const latest = getRecentPosts(3);
const { unfinished, temporary, clear } = useReadingHistory();
const revealed = ref(false);
const clearFailed = ref(false);

function clearHistory() {
  clear();
  clearFailed.value = temporary.value;
}
</script>
<template>
  <div class="shelf">
    <section v-if="unfinished.length" class="resume">
      <h2>Continue reading</h2>
      <RouterLink
        v-for="entry in unfinished"
        :key="entry.slug"
        class="note"
        :to="{ path: '/blog/' + entry.slug, hash: '#resume' }"
      >
        <SubjectGlyph :item="investigationFor(entry.slug)" />
        <span>{{ entry.post.frontmatter.title }}</span>
        <small>{{ Math.min(99, Math.max(1, Math.round(entry.fraction * 100))) }}% read</small>
      </RouterLink>
      <div class="history">
        <small>{{ temporary ? "Until you reload this tab" : "Saved in this browser" }}</small>
        <button @click="clearHistory">Clear reading history</button>
      </div>
    </section>
    <p v-if="clearFailed" class="resume" role="status">
      History cleared in this tab only. Saved notes may return when you reload.
      <button @click="clearHistory">Try again</button>
    </p>
    <section class="latest">
      <h2>Recent field notes</h2>
      <RouterLink v-for="note in latest" :key="note.slug" class="note" :to="'/blog/' + note.slug">
        <SubjectGlyph :item="investigationFor(note.slug)" />
        <span>{{ note.frontmatter.title }}</span>
        <time :datetime="note.frontmatter.date">{{ formatDate(note.frontmatter.date) }}</time>
      </RouterLink>
      <RouterLink class="all" to="/blog">Browse all field notes →</RouterLink>
    </section>
    <aside>
      <button
        class="compass"
        :aria-pressed="revealed"
        aria-label="Turn the compass"
        @click="revealed = !revealed"
      >
        <svg
          viewBox="-42 -42 84 84"
          width="84"
          height="84"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <circle r="34" />
          <circle r="29" stroke-dasharray="1 4" stroke-width="3" />
          <path d="M0-41V41M-41 0H41M-24-24L24 24M24-24L-24 24" opacity=".5" />
          <g class="needle">
            <path d="M0-31L7 0L0 31L-7 0Z" fill="#272650" />
            <path d="M0-31L7 0H-7Z" fill="currentColor" />
            <circle r="3" fill="#0b0d20" />
          </g>
        </svg>
      </button>
      <div aria-live="polite">
        <template v-if="revealed"
          ><h2>True north</h2>
          <p>
            The cartographer left a word in the margin. Try <em>lodestar</em> in the Spellbook.
          </p></template
        >
        <template v-else
          ><h2>On the workbench</h2>
          <p>
            Can a constellation explain a network outage?
            <RouterLink :to="{ path: '/', query: { ...$route.query, plate: 'wifi' } }">
              Try the Wi-Fi experiment
            </RouterLink>
            and watch the missing star return.
          </p></template
        >
      </div>
    </aside>
  </div>
</template>
<style scoped>
.shelf {
  border-top: 1px solid var(--archive-rule);
  padding: 2.5rem 0 4rem;
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 2.5rem 4rem;
}
.resume {
  grid-column: 1/-1;
}
h2 {
  font: clamp(1.35rem, 2.3vw, 1.7rem) var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
  margin-bottom: 0.7rem;
}
a,
button {
  color: var(--arcanaeum-mint);
  font: inherit;
  cursor: pointer;
  background: none;
  padding: 0;
  border: none;
}
a:hover,
button:hover {
  color: white;
  text-decoration: underline;
  text-underline-offset: 4px;
}
.note {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 0.8rem;
  align-items: center;
  padding: 0.85rem 0;
  border-bottom: 1px solid var(--archive-rule);
  color: var(--arcanaeum-text);
}
.note svg {
  color: var(--arcanaeum-brass);
  grid-row: 1/-1;
}
time,
small {
  color: var(--arcanaeum-muted);
  font-size: 0.875rem;
}
.history {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 0.85rem;
  font-size: 0.9rem;
}
.all {
  display: inline-block;
  margin-top: 1rem;
}
aside {
  align-self: center;
  display: flex;
  gap: 1rem;
  align-items: center;
  color: var(--arcanaeum-muted);
}
.compass {
  color: var(--arcanaeum-brass);
}
.needle {
  transform: rotate(33deg);
  transition: transform 0.9s ease-in-out;
}
.compass[aria-pressed="true"] .needle {
  transform: rotate(360deg);
}
@media (max-width: 900px) {
  .shelf {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 550px) {
  .note {
    grid-template-columns: auto 1fr;
    gap: 0.2rem 0.7rem;
  }
  .note svg {
    grid-row: 1/3;
  }
  time,
  .note small {
    grid-column: 2;
  }
  aside {
    align-items: start;
  }
  .compass svg {
    width: 54px;
    height: 54px;
  }
}
</style>
