<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { getAllPosts } from "@/blog/utils/blog-loader";
import { usePardon } from "@/conungeon/use-pardon";

const dialog = ref<HTMLDialogElement>();
const query = ref("");
const route = useRoute();
const { isWatchword, speak } = usePardon();
const shortcutLabel = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
const destinations = [
  { title: "Home", to: "/" },
  { title: "Field notes", to: "/blog" },
  { title: "Constellation", to: "/blog?view=stars" },
  { title: "Bookmarks", to: "/blog?saved=1" },
  { title: "About the Vice Magus", to: "/about" },
  { title: "Tools", to: "/#tools" },
  { title: "CryptoTron", to: "/cryptotron" },
  { title: "Heur Aegis DEX", to: "/heur-aegis-dex" },
  { title: "The Conungeon", to: "/conungeon" },
  { title: "Seven Channels", to: "/conungeon/channels" },
  { title: "Fifteen Stones", to: "/conungeon/stones" },
  ...getAllPosts().map(({ slug, frontmatter }) => ({
    title: frontmatter.title,
    to: "/blog/" + slug,
    tags: frontmatter.tags,
  })),
];
const matches = computed(() => {
  const term = query.value.toLowerCase().trim();
  if (term === "lodestar") {
    return [{ title: "✧ Follow the missing star", to: "/?plate=wifi&sky=midnight" }];
  }
  if (isWatchword(term)) {
    return [{ title: "✧ Break a seal on your pardon", to: "/conungeon/pardon" }];
  }
  return destinations.filter(
    (item) =>
      item.title.toLowerCase().includes(term) ||
      ("tags" in item && item.tags?.some((tag) => tag.toLowerCase().includes(term))),
  );
});
function destination(path: string) {
  const inArchive = route.name === "BlogList" || route.name === "BlogPost";
  return inArchive && path.startsWith("/blog/") ? { path, query: route.query } : path;
}
function choose() {
  speak(query.value);
  dialog.value?.close();
}
function open() {
  query.value = "";
  dialog.value?.querySelector(".choices")?.scrollTo(0, 0);
  dialog.value?.showModal();
  dialog.value?.querySelector("input")?.focus();
}
function shortcut(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (dialog.value?.open) dialog.value.close();
    else open();
  }
}
function move(step: number) {
  const options = Array.from(dialog.value?.querySelectorAll<HTMLElement>("input, a") ?? []);
  const current = options.findIndex((el) => el === document.activeElement);
  options[(current + step + options.length) % options.length]?.focus();
}
watch(
  () => route.fullPath,
  () => dialog.value?.close(),
);
onMounted(() => window.addEventListener("keydown", shortcut));
onUnmounted(() => window.removeEventListener("keydown", shortcut));
</script>
<template>
  <button
    type="button"
    class="invoke"
    aria-label="Open spellbook"
    aria-haspopup="dialog"
    aria-keyshortcuts="Control+k Meta+k"
    title="Open spellbook (Ctrl or Command + K)"
    @click="open"
  >
    <svg
      viewBox="0 0 26 24"
      width="22"
      height="22"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
    >
      <path d="M13 7Q7 3 2 5V19Q7 17 13 21Q19 17 24 19V5Q19 3 13 7V21" />
      <path d="M7 8V15M4 11.5H10M16 10L21 9M16 14L21 13" /></svg
    >Spellbook <kbd>{{ shortcutLabel }}</kbd>
  </button>
  <dialog
    ref="dialog"
    aria-labelledby="spell-title"
    @keydown.down.prevent="move(1)"
    @keydown.up.prevent="move(-1)"
    @click.self="dialog?.close()"
  >
    <section>
      <header>
        <h2 id="spell-title">Spellbook</h2>
        <button aria-label="Close spellbook" @click="dialog?.close()">Close</button>
      </header>
      <input
        type="text"
        v-model="query"
        autofocus
        aria-label="Find a page or field note"
        placeholder="Find a page, note or topic"
        @keydown.enter.prevent="dialog?.querySelector('a')?.click()"
      />
      <div class="choices">
        <RouterLink
          v-for="item in matches"
          :key="item.to"
          :to="destination(item.to)"
          @click="choose"
          >{{ item.title }}</RouterLink
        >
        <p v-if="!matches.length" role="status">
          No matching pages. Try a shorter name or a topic like Linux.
        </p>
      </div>
      <small>↑ ↓ to explore · Enter to open · Esc to close</small>
    </section>
  </dialog>
</template>
<style scoped>
button {
  color: var(--arcanaeum-brass);
  border: none;
  cursor: pointer;
  background: none;
  font: inherit;
}
.invoke,
header {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}
kbd {
  font: 0.75rem var(--arcanaeum-font-mono);
  padding: 0.05rem 0.35rem;
  border: 1px solid #ecc68465;
  border-radius: 5px;
}
dialog {
  margin: auto;
  width: min(92%, 520px);
  background: #13152f;
  border: 1px solid #ecc68485;
  border-radius: 1rem;
  color: var(--arcanaeum-text);
  box-shadow: 0 24px 90px #0007;
}
dialog::backdrop {
  background: #06081cbb;
  backdrop-filter: blur(6px);
}
section {
  padding: 1.4rem;
}
header {
  justify-content: space-between;
  margin-bottom: 1rem;
}
h2 {
  color: var(--arcanaeum-brass);
  font: 1.6rem var(--arcanaeum-font-display);
}
input {
  background: var(--arcanaeum-ink);
  color: inherit;
  border: 1px solid var(--archive-rule);
  border-radius: 0.4rem;
  padding: 0.7rem;
  width: 100%;
  font: inherit;
}
input::placeholder,
small {
  color: var(--arcanaeum-muted);
}
.choices {
  max-height: 42dvh;
  overflow: auto;
  margin: 1rem 0;
}
a {
  display: block;
  color: var(--arcanaeum-mint);
  padding: 0.55rem;
}
a:focus-visible {
  outline-offset: -2px;
}
a:hover,
a:focus-visible,
section:has(input:focus) a:first-child {
  background: #72efdc17;
}
@media (max-width: 960px) {
  kbd {
    display: none;
  }
}
@media (max-width: 760px) {
  .invoke {
    position: absolute;
    right: 0;
    top: 1.05rem;
    font-size: 0;
    width: 2rem;
    height: 2rem;
    justify-content: center;
    gap: 0;
  }
}
</style>
