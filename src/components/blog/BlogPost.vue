<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useReadingHistory } from "@/blog/composables/use-reading-history";
import { formatDate } from "@/blog/utils/date";
import { getAllPosts, getPostBySlug } from "@/blog/utils/blog-loader";
import { getRelatedPosts } from "@/blog/utils/blog-searcher";
import { useBookmarks } from "@/blog/composables/use-bookmarks";
import SubjectGlyph from "../SubjectGlyph.vue";
import { investigationFor } from "@/blog/investigations";
import type { BlogPost } from "@/blog/types";

const { bookmarks, toggleBookmark, temporary } = useBookmarks();
const route = useRoute();
const { position, remember } = useReadingHistory();
const props = defineProps<{ slug: string }>();
const post = ref<BlogPost>();
const loading = ref(true);
const content = ref<HTMLElement>();
const progress = ref(0);
const posts = getAllPosts();
const index = computed(() => posts.findIndex((p) => p.slug === props.slug));
const related = computed(() => (post.value ? getRelatedPosts(post.value) : []));
const investigation = computed(() => investigationFor(props.slug));

// Store a fraction of the article body so opening the contents or resizing the window
// doesn't include the changing header height in the saved position.
let pending: { slug: string; fraction: number } | undefined;
let timer: number | undefined;
let enteredBody = false;
function flush() {
  window.clearTimeout(timer);
  if (pending) remember(pending.slug, pending.fraction);
  pending = undefined;
}
function record() {
  measure();
  if (!content.value || !post.value || loading.value) return;
  const { top, height, bottom } = content.value.getBoundingClientRect();
  if (top >= 0) {
    // Opening at the title must leave earlier progress intact.
    if (enteredBody) {
      enteredBody = false;
      pending = { slug: post.value.slug, fraction: 0 };
      flush();
    }
    return;
  }
  if (height <= window.innerHeight) return;
  enteredBody = true;
  const fraction = bottom <= window.innerHeight + 1 ? 1 : -top / (height - window.innerHeight);
  pending = { slug: post.value.slug, fraction };
  window.clearTimeout(timer);
  timer = window.setTimeout(flush, 250);
}
function measure() {
  if (!content.value) return;
  const end = content.value.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
  progress.value = end > 0 ? Math.min(1, window.scrollY / end) : 1;
}
watch(
  () => props.slug,
  async (slug, _, onCleanup) => {
    let current = true;
    onCleanup(() => {
      current = false;
    });
    flush();
    enteredBody = false;
    loading.value = true;
    const result = await getPostBySlug(slug);
    if (!current) return;
    post.value = result;
    loading.value = false;
    await nextTick();
    if (route.hash === "#resume" && position(slug)) {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      if (!current || !content.value) return;
      const saved = route.hash === "#resume" && position(slug);
      if (saved) {
        const { top, height } = content.value.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + top + saved * Math.max(0, height - window.innerHeight));
      }
    }
    measure();
  },
  { immediate: true },
);
onMounted(() => {
  window.addEventListener("pagehide", flush);
  window.addEventListener("scroll", record, { passive: true });
  window.addEventListener("resize", measure);
});
onUnmounted(() => {
  window.removeEventListener("pagehide", flush);
  window.removeEventListener("scroll", record);
  flush();
  window.removeEventListener("resize", measure);
});

function jump(id: string) {
  const heading = document.getElementById(id);
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView();
}

async function copyExample(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>(".copy-code");
  const code = button?.nextElementSibling?.querySelector("code");
  if (!button || !code) return;
  try {
    await navigator.clipboard.writeText(code.textContent ?? "");
    button.textContent = "Copied";
  } catch {
    window.getSelection()?.selectAllChildren(code);
    button.textContent = "Code selected. Copy manually.";
  }
  window.setTimeout(() => {
    button.textContent = "Copy code";
  }, 2500);
}
</script>

<template>
  <div class="reader">
    <RouterLink :to="{ path: '/blog', query: $route.query }">← Back to field notes</RouterLink>
    <p v-if="loading" role="status">Loading field note…</p>
    <h1 v-else-if="!post">Field note unavailable</h1>
    <article v-else class="blog-post" :key="post.slug">
      <div
        class="progress"
        aria-hidden="true"
        :style="{ transform: 'scaleX(' + progress + ')' }"
      ></div>
      <header>
        <h1 id="page-title" tabindex="-1">{{ post.frontmatter.title }}</h1>
        <p class="excerpt">{{ post.frontmatter.excerpt }}</p>
        <time :datetime="post.frontmatter.date">{{ formatDate(post.frontmatter.date) }}</time> ·
        {{ post.readingTime }} min read
        <template v-if="post.frontmatter.author">
          · <RouterLink to="/about">{{ post.frontmatter.author }}</RouterLink></template
        >
        <button class="bookmark" :aria-pressed="bookmarks.has(slug)" @click="toggleBookmark(slug)">
          <svg
            width="17"
            height="20"
            viewBox="0 0 17 20"
            stroke="currentColor"
            :fill="bookmarks.has(slug) ? 'currentColor' : 'none'"
            aria-hidden="true"
          >
            <path d="M2 1H15V18L8.5 13L2 18Z" />
          </svg>
          {{ bookmarks.has(slug) ? "Bookmarked" : "Bookmark" }}
        </button>
        <p v-if="temporary" role="status">
          Bookmarks last until you reload this tab. Browser storage is unavailable.
        </p>
      </header>
      <nav
        v-if="investigation"
        class="series"
        :aria-label="investigation.chapters.length > 1 ? 'Series' : 'Investigation'"
      >
        <h2>
          <RouterLink class="illustration" :to="{ path: '/', query: { plate: investigation.id } }"
            ><SubjectGlyph :item="investigation" />{{ investigation.title }} ↗</RouterLink
          >
        </h2>
        <template v-if="investigation.chapters.length > 1">
          <RouterLink
            v-for="chapter in investigation.chapters"
            :key="chapter.slug"
            :to="{ path: '/blog/' + chapter.slug, query: $route.query }"
            >{{ chapter.number }}. {{ chapter.label }}</RouterLink
          >
        </template>
      </nav>
      <details v-if="post.sections.length">
        <summary>On this page</summary>
        <button v-for="section in post.sections" :key="section.id" @click="jump(section.id)">
          {{ section.title }}
        </button>
      </details>
      <div ref="content" class="post-content" v-html="post.content" @click="copyExample"></div>
      <footer>
        <RouterLink
          v-for="tag in post.frontmatter.tags"
          :key="tag"
          :to="{ name: 'BlogTag', params: { tag } }"
          >#{{ tag }}</RouterLink
        >
      </footer>
      <nav v-if="related.length" aria-label="Related notes">
        <h2>Related field notes</h2>
        <RouterLink
          v-for="note in related"
          :key="note.slug"
          :to="{ path: '/blog/' + note.slug, query: $route.query }"
          >{{ note.frontmatter.title }}</RouterLink
        >
      </nav>
      <nav class="adjacent" aria-label="Chronological">
        <RouterLink
          v-if="posts[index + 1]"
          :to="{ path: '/blog/' + posts[index + 1].slug, query: $route.query }"
          >← {{ posts[index + 1].frontmatter.title }}</RouterLink
        >
        <RouterLink
          v-if="posts[index - 1]"
          :to="{ path: '/blog/' + posts[index - 1].slug, query: $route.query }"
          >{{ posts[index - 1].frontmatter.title }} →</RouterLink
        >
      </nav>
      <button
        class="top"
        v-if="progress > 0.1"
        aria-label="Back to top"
        @click="jump('page-title')"
      >
        ↑
      </button>
    </article>
  </div>
</template>

<style>
@import "highlight.js/styles/atom-one-dark.css";
@import "@/assets/blog/theme.css";
</style>
<style scoped>
nav h2 a.illustration {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--arcanaeum-brass);
}
.illustration svg {
  flex-shrink: 0;
}
.reader {
  width: min(88%, 790px);
  margin: 2.5rem auto 6rem;
  color: var(--arcanaeum-muted);
  overflow-wrap: anywhere;
}
.reader .bookmark {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-left: 1rem;
  vertical-align: middle;
  padding: 0.35rem 0;
}
.reader .bookmark[aria-pressed="true"] {
  color: var(--arcanaeum-brass);
}
.bookmark[aria-pressed="true"] svg {
  animation: settle 0.35s ease-out;
}
@keyframes settle {
  from {
    transform: translateY(-6px);
  }
  to {
    transform: translateY(0);
  }
}
@media (max-width: 650px) {
  .reader .bookmark {
    display: flex;
    margin: 0.25rem 0 0;
  }
}
.progress {
  position: fixed;
  inset: 0 0 auto;
  z-index: 5;
  height: 3px;
  background: var(--arcanaeum-brass);
  transform-origin: left;
}
h1 {
  font-size: clamp(2rem, 5vw, 3.6rem);
  line-height: 1.1;
  letter-spacing: -0.04em;
  color: var(--arcanaeum-text);
  margin: 2rem 0 1rem;
}
.excerpt {
  font-size: 1.2rem;
  margin-bottom: 1rem;
}
a,
button,
summary,
.post-content :deep(a),
.post-content :deep(.copy-code) {
  font: inherit;
  padding: 0;
  color: var(--arcanaeum-mint);
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
}
a:hover,
button:hover,
summary:hover,
.post-content :deep(a:hover),
.post-content :deep(.copy-code:hover) {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
details,
nav,
footer {
  border-block-start: 1px solid var(--archive-rule);
  margin: 1.5rem 0;
  padding-top: 1rem;
}
details button,
nav a {
  display: block;
  padding: 0.35rem 0;
}
details {
  border-bottom: 1px solid var(--archive-rule);
  padding-bottom: 1rem;
}
nav h2 {
  color: var(--arcanaeum-brass);
  font: 1.25rem var(--arcanaeum-font-display);
  margin-bottom: 0.5rem;
}
nav a[aria-current] {
  color: var(--arcanaeum-text);
  font-weight: 600;
}
footer,
.adjacent {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem 1rem;
}
.adjacent {
  justify-content: space-between;
}
.top {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  border-radius: 50%;
  border: 1px solid var(--archive-rule);
  background: var(--arcanaeum-ink);
  width: 44px;
  height: 44px;
  text-align: center;
  font-size: 1.4rem;
}
.post-content :deep(h2) {
  scroll-margin-top: 1rem;
}
.post-content :deep(.example) {
  background: var(--blog-background-light);
  margin: 2rem 0;
  border-left: 2px solid var(--arcanaeum-brass);
}
.post-content :deep(.copy-code) {
  display: block;
  margin-left: auto;
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
}
.post-content :deep(strong) {
  font-weight: 700;
}
.post-content {
  max-width: 72ch;
  margin-inline: auto;
  min-width: 0;
  overflow-wrap: anywhere;
  font-family: var(--blog-font-primary);
  line-height: var(--blog-line-height-relaxed);
  font-size: var(--blog-font-size-lg);
  color: var(--blog-text-primary);
  margin-bottom: var(--blog-spacing-2xl);
}

.post-content :deep(h2) {
  font-family: var(--blog-font-heading);
  margin-top: calc(var(--blog-spacing-2xl) + var(--blog-spacing-sm));
  margin-bottom: var(--blog-spacing-lg);
  color: var(--blog-text-primary);
  font-size: var(--blog-font-size-2xl);
  line-height: var(--blog-line-height-tight);
}

.post-content :deep(h3) {
  font-family: var(--blog-font-heading);
  margin-top: var(--blog-spacing-xl);
  margin-bottom: var(--blog-spacing-md);
  color: var(--blog-text-primary);
  font-size: var(--blog-font-size-xl);
  line-height: var(--blog-line-height-tight);
}

.post-content :deep(h4) {
  font-family: var(--blog-font-heading);
  margin-top: var(--blog-spacing-lg);
  margin-bottom: var(--blog-spacing-sm);
  color: var(--blog-text-primary);
  font-size: var(--blog-font-size-lg);
  line-height: var(--blog-line-height-tight);
}

.post-content :deep(p) {
  margin-bottom: var(--blog-spacing-lg);
}

.post-content :deep(ul),
.post-content :deep(ol) {
  margin-bottom: var(--blog-spacing-lg);
  padding-left: var(--blog-spacing-xl);
}

.post-content :deep(li) {
  margin-bottom: var(--blog-spacing-sm);
}

.post-content :deep(pre) {
  max-width: 100%;
  overflow-wrap: normal;
  background: var(--blog-background-light);
  padding: var(--blog-spacing-lg);
  border-radius: var(--blog-radius-md);
  overflow-x: auto;
  margin: 0;
  font-family: var(--blog-font-mono);
}

.post-content :deep(code) {
  background: var(--blog-background-light);
  padding: var(--blog-spacing-xs) var(--blog-spacing-sm);
  border-radius: var(--blog-radius-sm);
  font-size: 0.9em;
  font-family: var(--blog-font-mono);
}

.post-content :deep(.hljs-comment) {
  color: #aab3cc;
}
.post-content :deep(pre code) {
  background: none;
  padding: 0;
}

.post-content :deep(blockquote) {
  border-left: 4px solid var(--blog-primary);
  padding-left: var(--blog-spacing-lg);
  margin: var(--blog-spacing-xl) 0;
  font-style: italic;
  color: var(--blog-text-secondary);
  background: var(--blog-background-light);
  padding: var(--blog-spacing-lg);
  border-radius: 0 var(--blog-radius-md) var(--blog-radius-md) 0;
}

.post-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: var(--blog-radius-md);
  margin: var(--blog-spacing-xl) 0;
  box-shadow: var(--blog-shadow-sm);
}

.post-content :deep(table) {
  /* Size columns by whole words before scrolling inside the article. */
  display: block;
  overflow-x: auto;
  overflow-wrap: normal;
  width: 100%;
  font-size: var(--blog-font-size-base);
  line-height: var(--blog-line-height-base);
  border-collapse: collapse;
  margin: var(--blog-spacing-xl) 0;
}

.post-content :deep(table code),
.post-content :deep(th) {
  white-space: nowrap;
}

.post-content :deep(th),
.post-content :deep(td) {
  padding: var(--blog-spacing-sm) 0.75rem;
  border: 1px solid var(--blog-border);
  text-align: left;
  vertical-align: top;
}

.post-content :deep(th) {
  background: var(--blog-background-light);
  font-weight: 600;
  color: var(--blog-text-primary);
}

@media (max-width: 600px) {
  .post-content {
    font-size: 1.05rem;
  }
  .post-content :deep(h2) {
    font-size: 1.45rem;
  }
  .post-content :deep(pre) {
    padding: 0.85rem;
  }
}
</style>
