<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter, type LocationQueryRaw } from "vue-router";
import { formatMonth, formatDate } from "@/blog/utils/date";
import { laptop } from "@/blog/investigations";
import { useBlog } from "@/blog/composables/use-blog";
import { useBookmarks } from "@/blog/composables/use-bookmarks";
import NoteConstellation from "./NoteConstellation.vue";
import LaptopPlate from "@/components/LaptopPlate.vue";
import TagSelect from "./TagSelect.vue";

const { allTags, allAuthors, posts, loadPosts, filterPostsByFilters } = useBlog();
loadPosts();
const route = useRoute();
const router = useRouter();
const { bookmarks, temporary } = useBookmarks();
const savedOnly = computed(() => route.query.saved === "1");
const chart = computed(() => route.query.view === "stars");
const param = (name: string) => String(route.query[name] ?? "");
function update(changes: LocationQueryRaw) {
  router.replace({ query: { ...route.query, star: undefined, page: undefined, ...changes } });
}
const tags = computed(() => param("tags").split(",").filter(Boolean));
const matching = computed(() =>
  filterPostsByFilters({
    search: param("q").trim(),
    tags: tags.value,
    author: param("author"),
    featured: param("featured") === "1" || undefined,
  }),
);
const filtered = computed(() =>
  savedOnly.value
    ? matching.value.filter((post) => bookmarks.value.has(post.slug))
    : matching.value,
);
const hasFilters = computed(() =>
  Boolean(
    savedOnly.value || param("q") || tags.value.length || param("author") || param("featured"),
  ),
);
const getTagCount = (tag: string) =>
  posts.value.filter((p) => p.frontmatter.tags?.includes(tag)).length;
const perPage = 9;
const pages = computed(() => Math.ceil(filtered.value.length / perPage));
const page = computed(() =>
  Math.max(1, Math.min(pages.value, Math.floor(Number(param("page"))) || 1)),
);
const entries = computed(() =>
  filtered.value.slice((page.value - 1) * perPage, page.value * perPage),
);
function toggleTag(tag: string) {
  const next = tags.value.includes(tag)
    ? tags.value.filter((item) => item !== tag)
    : [...tags.value, tag];
  update({ tags: next.join(",") || undefined });
}
function changePage(next: number) {
  update({ page: next });
  document.getElementById("results")?.focus();
}
</script>

<template>
  <div class="archive">
    <h1>Commits &amp; Conjurations</h1>
    <p class="subtitle">Field notes from my homelab. <a href="/rss.xml">RSS ↗</a></p>
    <section class="series" v-if="!chart && !hasFilters && page === 1">
      <LaptopPlate />
      <div>
        <h2>{{ laptop.title }}</h2>
        <p>{{ laptop.introduction }}</p>
        <RouterLink :to="'/blog/' + laptop.chapters[0].slug"
          >Start the three-part series →</RouterLink
        >
      </div>
    </section>
    <div class="controls">
      <input
        type="search"
        placeholder="Search field notes"
        aria-label="Search field notes"
        class="search-input"
        :value="param('q')"
        @input="update({ q: ($event.target as HTMLInputElement).value || undefined })"
      />
      <details>
        <summary>Filters</summary>
        <div class="filters">
          <TagSelect
            :all-tags="allTags"
            :selected-tags="tags"
            :get-tag-count="getTagCount"
            @update:selected-tags="
              (values: string[]) => update({ tags: values.join(',') || undefined })
            "
          />
          <select
            v-if="allAuthors.length > 1"
            aria-label="Filter by author"
            :value="param('author')"
            @change="update({ author: ($event.target as HTMLSelectElement).value || undefined })"
          >
            <option value="">All authors</option>
            <option v-for="author in allAuthors" :key="author">{{ author }}</option>
          </select>
          <label
            ><input
              type="checkbox"
              :checked="param('featured') === '1'"
              @change="update({ featured: param('featured') === '1' ? undefined : '1' })"
            />
            Featured only</label
          >
        </div>
      </details>
    </div>
    <div class="modes">
      <button :aria-pressed="!chart" @click="update({ view: undefined })">List</button>
      <button :aria-pressed="chart" @click="update({ view: 'stars' })">Constellation</button>
      <button :aria-pressed="savedOnly" @click="update({ saved: savedOnly ? undefined : '1' })">
        Bookmarks ({{ bookmarks.size }})
      </button>
    </div>
    <p v-if="temporary && savedOnly">Bookmarks are available in this tab until you reload.</p>
    <div class="results" id="results" tabindex="-1">
      <span role="status"
        >{{ filtered.length }} {{ filtered.length === 1 ? "note" : "notes"
        }}{{ tags.length ? " tagged " + tags.join(", ") : ""
        }}{{ param("featured") === "1" ? " · Featured" : "" }}</span
      >
      <button
        v-if="hasFilters"
        @click="router.replace({ path: '/blog', query: { view: route.query.view } })"
      >
        Clear filters
      </button>
    </div>
    <p v-if="savedOnly && !bookmarks.size">
      Open a field note and choose Bookmark to keep it here.
    </p>
    <p v-else-if="!filtered.length">
      No matching field notes. Try fewer tags or a different search.
    </p>
    <NoteConstellation v-if="chart && entries.length" :posts="entries" />
    <template v-else>
      <template v-for="(post, index) in entries" :key="post.slug">
        <h2
          v-if="
            !param('q') &&
            (!index ||
              formatMonth(entries[index - 1].frontmatter.date) !==
                formatMonth(post.frontmatter.date))
          "
          class="month"
        >
          {{ formatMonth(post.frontmatter.date) }}
        </h2>
        <article>
          <h2>
            <RouterLink :to="{ path: '/blog/' + post.slug, query: route.query }">{{
              post.frontmatter.title
            }}</RouterLink>
          </h2>
          <small
            ><time :datetime="post.frontmatter.date">{{ formatDate(post.frontmatter.date) }}</time>
            · {{ post.readingTime }} min</small
          >
          <p>{{ post.frontmatter.excerpt }}</p>
          <div class="topics">
            <button
              v-for="tag in post.frontmatter.tags?.slice(0, 3)"
              :key="tag"
              :aria-pressed="tags.includes(tag)"
              @click="toggleTag(tag)"
            >
              #{{ tag }}
            </button>
          </div>
        </article>
      </template>
    </template>
    <nav v-if="pages > 1" aria-label="Archive pages">
      <button :disabled="page === 1" @click="changePage(page - 1)">Previous</button>
      Page {{ page }} of {{ pages }}
      <button :disabled="page === pages" @click="changePage(page + 1)">Next</button>
    </nav>
  </div>
</template>
<style>
@import "@/assets/blog/theme.css";
</style>
<style scoped>
.archive {
  width: min(88%, 900px);
  margin: clamp(2rem, 5vw, 4rem) auto 6rem;
  color: var(--arcanaeum-muted);
}
h1 {
  font: clamp(1.85rem, 5vw, 3.45rem) / 1.2 var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
}
.subtitle {
  margin-top: 0.6rem;
}
.series {
  display: flex;
  align-items: center;
  gap: 2rem;
  margin-top: 2rem;
  border-block: 1px solid var(--archive-rule);
  padding: 1rem 0;
}
.series svg {
  width: 26%;
  flex-shrink: 0;
}
.series h2 {
  color: var(--arcanaeum-text);
  font-size: clamp(1.5rem, 3vw, 2rem);
  line-height: 1.2;
}
.series p {
  margin: 0.45rem 0;
}
a,
button,
summary {
  color: var(--arcanaeum-mint);
  background: none;
  padding: 0;
  border: 0;
  font: inherit;
  cursor: pointer;
}
a:hover,
button:hover,
summary:hover,
button[aria-pressed="true"] {
  color: white;
  text-decoration: underline;
  text-underline-offset: 4px;
}
.controls,
.results,
nav,
.topics {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}
.controls {
  margin: 2rem 0 1rem;
  align-items: baseline;
}
details {
  display: contents;
}
summary {
  order: 1;
  padding: 0.5rem;
}
.filters {
  flex-basis: 100%;
  order: 2;
  display: grid;
  gap: 1rem;
}
.search-input,
select {
  padding: 0.7rem 1rem;
  flex: 1;
  min-width: 0;
  color: var(--arcanaeum-text);
  font: inherit;
  background: #11142b;
  border: 1px solid #6d7192;
  border-radius: 0.5rem;
}
.search-input::placeholder {
  color: var(--arcanaeum-muted);
}
.results {
  font-size: 0.9rem;
  justify-content: space-between;
  margin-bottom: 1rem;
}
.modes {
  display: flex;
  gap: 0.7rem 1.25rem;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--archive-rule);
  margin-bottom: 1rem;
  font-size: 0.95rem;
}
.modes button {
  padding: 0.45rem 0 0.8rem;
}
.modes button[aria-pressed="true"] {
  text-decoration: none;
  color: var(--arcanaeum-brass);
  box-shadow: inset 0 -2px currentColor;
}
.modes button:last-child {
  margin-left: auto;
}
.month {
  font: 1.25rem var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
  margin: 2rem 0 0.25rem;
}
article {
  padding: 1.25rem 0;
  border-bottom: 1px solid var(--archive-rule);
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: baseline;
  gap: 0.45rem 1rem;
}
article h2 {
  font-size: 1.35rem;
  line-height: 1.35;
  color: var(--arcanaeum-text);
}
article h2 a {
  color: inherit;
}
article p,
.topics {
  grid-column: 1/-1;
}
.topics {
  font-size: 0.875rem;
  gap: 0.2rem 0.9rem;
}
.topics button {
  min-height: 32px;
}
nav {
  justify-content: space-between;
  margin-top: 2rem;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
@media (max-width: 650px) {
  article {
    display: block;
  }
  article p {
    margin: 0.4rem 0;
  }
  .series {
    display: block;
    position: relative;
  }
  .series svg {
    float: right;
    width: 31%;
    margin: 0 0 0.5rem 0.5rem;
  }
  .search-input {
    width: 10rem;
  }
}
</style>
