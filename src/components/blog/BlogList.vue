<template>
  <div class="blog-container">
    <header class="blog-header">
      <h1>{{ blogTitle }}</h1>
      <p>Crafting code, weaving algorithms, and brewing solutions in the realm of technology</p>
    </header>

    <!-- Search and Filters -->
    <div class="blog-controls">
      <div class="search-container">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search posts..."
          aria-label="Search posts"
          class="blog-input search-input"
          @input="handleSearch"
        />
        <button
          v-if="searchQuery"
          @click="clearSearch"
          class="clear-search"
          aria-label="Clear search"
        >
          ✕
        </button>
      </div>

      <div class="filters-container">
        <TagSelect
          :all-tags="allTags"
          v-model:selected-tags="selectedTags"
          :get-tag-count="getTagCount"
        />

        <select
          v-model="selectedAuthor"
          class="blog-input filter-select"
          aria-label="Filter by author"
        >
          <option value="">All Authors</option>
          <option v-for="author in allAuthors" :key="author" :value="author">
            {{ author }}
          </option>
        </select>

        <button
          @click="showFeaturedOnly = !showFeaturedOnly"
          :aria-pressed="showFeaturedOnly"
          :class="{ active: showFeaturedOnly }"
          class="blog-btn blog-btn-secondary featured-toggle"
        >
          Featured
        </button>
      </div>
    </div>

    <!-- Search Results Info -->
    <div v-if="searchQuery" class="search-info">
      <p>
        Found {{ filteredPosts.length }} result{{ filteredPosts.length !== 1 ? "s" : "" }} for "{{
          searchQuery
        }}"
      </p>
    </div>

    <!-- Posts Area -->
    <div class="posts-area">
      <!-- Loading State -->
      <div v-if="postsLoading" class="blog-loading">Loading posts...</div>

      <!-- Error State -->
      <div v-if="error" class="blog-error">
        {{ error }}
      </div>

      <TransitionGroup
        name="posts-fade"
        tag="div"
        class="posts-grid"
        v-if="!postsLoading && !error && filteredPosts.length > 0"
      >
        <article v-for="post in paginatedPosts" :key="post.slug" class="blog-card post-card">
          <div class="post-meta">
            <time>{{ formatDate(post.frontmatter.date) }}</time>
            <span v-if="post.frontmatter.featured" class="blog-badge blog-badge-featured">
              Featured
            </span>
            <span class="blog-badge blog-badge-reading-time">{{ post.readingTime }} min read</span>
          </div>

          <h2>
            <RouterLink :to="{ path: '/blog/' + post.slug, query: route.query }">{{
              post.frontmatter.title
            }}</RouterLink>
          </h2>

          <p class="excerpt">{{ post.frontmatter.excerpt }}</p>

          <div class="post-footer">
            <div class="post-tags">
              <button
                v-for="tag in post.frontmatter.tags?.slice(0, 3)"
                :key="tag"
                class="blog-tag tag"
                :aria-label="`Filter by tag: ${tag}`"
                @click.stop="selectTag(tag)"
              >
                {{ tag }}
              </button>
              <span
                v-if="post.frontmatter.tags && post.frontmatter.tags.length > 3"
                class="tag-more"
              >
                +{{ post.frontmatter.tags.length - 3 }}
              </span>
            </div>

            <div class="post-author" v-if="post.frontmatter.author">
              <button
                :aria-label="`Filter by author: ${post.frontmatter.author}`"
                @click.stop="selectAuthor(post.frontmatter.author!)"
              >
                by {{ post.frontmatter.author }}
              </button>
            </div>
          </div>

          <RouterLink :to="{ path: '/blog/' + post.slug, query: route.query }" class="read-more"
            >Read more →</RouterLink
          >
        </article>
      </TransitionGroup>

      <!-- Empty State -->
      <Transition name="fade">
        <div v-if="!postsLoading && !error && filteredPosts.length === 0" class="empty-state">
          <h3>No posts found</h3>
          <p>Try adjusting your search or filter criteria.</p>
          <button @click="clearAllFilters" class="blog-btn blog-btn-primary">
            Clear All Filters
          </button>
        </div>
      </Transition>
    </div>

    <!-- Pagination -->
    <div v-if="totalPages > 1" class="blog-pagination">
      <button @click="currentPage--" :disabled="currentPage === 1" class="blog-page-btn">
        Previous
      </button>

      <span class="blog-page-info"> Page {{ currentPage }} of {{ totalPages }} </span>

      <button @click="currentPage++" :disabled="currentPage === totalPages" class="blog-page-btn">
        Next
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatDate } from "@/blog/utils/date";
import { ref, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useBlog } from "@/blog/composables/use-blog";
import TagSelect from "./TagSelect.vue";
import type { BlogPostMetadata, BlogFilters } from "@/blog/types";

const blogTitle = "Commits & Conjurations";

const router = useRouter();
const route = useRoute();
const { posts, postsLoading, error, allTags, allAuthors, loadPosts, filterPostsByFilters } =
  useBlog();

const param = (name: string) => String(route.query[name] ?? "");
const searchQuery = ref(param("q"));
const selectedTags = ref(param("tags").split(",").filter(Boolean));
const selectedAuthor = ref(param("author"));
const showFeaturedOnly = ref(param("featured") === "1");
const currentPage = ref(Number(param("page")) || 1);
const postsPerPage = 9;

const filters = computed(
  (): BlogFilters => ({
    search: searchQuery.value,
    tags: selectedTags.value.length > 0 ? selectedTags.value : undefined,
    author: selectedAuthor.value || undefined,
    featured: showFeaturedOnly.value || undefined,
  }),
);

const filteredPosts = computed((): BlogPostMetadata[] => {
  return filterPostsByFilters(filters.value);
});

const totalPages = computed((): number => {
  return Math.ceil(filteredPosts.value.length / postsPerPage);
});

const paginatedPosts = computed((): BlogPostMetadata[] => {
  const start = (currentPage.value - 1) * postsPerPage;
  const end = start + postsPerPage;
  return filteredPosts.value.slice(start, end);
});

const getTagCount = (tag: string): number => {
  return posts.value.filter((post) => post.frontmatter.tags?.includes(tag)).length;
};

const handleSearch = (): void => {
  currentPage.value = 1; // Reset to first page on search
};

const clearSearch = (): void => {
  searchQuery.value = "";
};

const selectTag = (tag: string): void => {
  const index = selectedTags.value.indexOf(tag);
  if (index === -1) {
    selectedTags.value.push(tag);
  } else {
    selectedTags.value.splice(index, 1);
  }
  currentPage.value = 1;
};

const selectAuthor = (author: string): void => {
  selectedAuthor.value = author;
  currentPage.value = 1;
};

const clearAllFilters = (): void => {
  searchQuery.value = "";
  selectedTags.value = [];
  selectedAuthor.value = "";
  showFeaturedOnly.value = false;
  currentPage.value = 1;
};

// Reset page when filters change
watch(filters, () => {
  currentPage.value = 1;
});

watch([filters, currentPage], () => {
  router.replace({
    query: {
      q: searchQuery.value || undefined,
      tags: selectedTags.value.join(",") || undefined,
      author: selectedAuthor.value || undefined,
      featured: showFeaturedOnly.value ? "1" : undefined,
      page: currentPage.value > 1 ? currentPage.value : undefined,
    },
  });
});

loadPosts();
currentPage.value = Math.max(1, Math.min(totalPages.value, Math.floor(currentPage.value)));
</script>

<style>
@import "@/assets/blog/theme.css";
</style>

<style scoped>
.blog-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--blog-spacing-xl);
}

.blog-nav {
  margin-bottom: var(--blog-spacing-lg);
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: var(--blog-spacing-xs);
  color: var(--blog-text-muted);
  text-decoration: none;
  font-size: 0.95rem;
  font-weight: 500;
  transition: all var(--blog-transition-base);
  padding: var(--blog-spacing-xs) var(--blog-spacing-sm);
  border-radius: var(--blog-radius-md);
  border: 1px solid transparent;
  line-height: 1;
}

.back-link:hover {
  color: var(--blog-primary-light);
  background: var(--blog-background-elevated);
  border-color: var(--blog-border-mystical);
  transform: translateX(-4px);
}

.blog-header {
  text-align: center;
  margin-bottom: var(--blog-spacing-2xl);
}

.blog-header h1 {
  font-family: var(--arcanaeum-font-display);
  font-weight: 400;
  font-size: clamp(2rem, 5vw, 3rem);
  margin-bottom: var(--blog-spacing-sm);
  color: var(--blog-text-primary);
}

.blog-header p {
  font-size: var(--blog-font-size-xl);
  color: var(--blog-text-muted);
}

.blog-controls {
  display: flex;
  gap: var(--blog-spacing-xl);
  margin-bottom: var(--blog-spacing-xl);
  flex-wrap: wrap;
  align-items: center;
}

.search-container {
  position: relative;
  flex: 1;
  min-width: min(300px, 100%);
}

.search-input {
  width: 100%;
}

.clear-search {
  position: absolute;
  right: var(--blog-spacing-sm);
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--blog-spacing-sm);
  color: var(--blog-text-muted);
}

.filters-container {
  display: flex;
  flex-wrap: wrap;
  max-width: 100%;
  min-width: 0;
  gap: var(--blog-spacing-md);
  align-items: center;
}

.filter-select {
  background: var(--blog-background);
  cursor: pointer;
}

.featured-toggle.active {
  border-color: var(--blog-secondary);
  background: var(--blog-secondary);
  color: white;
}

.blog-tags {
  display: flex;
  gap: var(--blog-spacing-sm);
  margin-bottom: var(--blog-spacing-xl);
  flex-wrap: wrap;
  justify-content: center;
}

.tag-btn {
  border: 2px solid var(--blog-border);
  border-radius: var(--blog-radius-full);
  font-size: 0.9rem;
}

.tag-btn.active {
  border-color: var(--blog-primary);
  background: var(--blog-primary);
  color: white;
}

.search-info {
  margin-bottom: var(--blog-spacing-lg);
  padding: var(--blog-spacing-md);
  background: var(--blog-background-light);
  border-radius: var(--blog-radius-md);
  text-align: center;
}

.posts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 350px), 1fr));
  gap: var(--blog-spacing-xl);
  margin-bottom: var(--blog-spacing-2xl);
}

.post-author button {
  background: none;
  border: 0;
  font: inherit;
  color: inherit;
}
.post-card {
  padding: var(--blog-spacing-lg);
  display: flex;
  flex-direction: column;
  height: 100%;
}

.post-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--blog-spacing-md);
  font-size: 0.9rem;
  color: var(--blog-text-muted);
  flex-wrap: wrap;
  gap: var(--blog-spacing-sm);
}

.post-card h2 {
  font-family: var(--blog-font-heading);
  margin-bottom: var(--blog-spacing-md);
  color: var(--blog-text-primary);
  line-height: var(--blog-line-height-tight);
  flex-grow: 0;
  font-size: 1.35rem;
  font-weight: 600;
}

.excerpt {
  font-family: var(--blog-font-primary);
  color: var(--blog-text-secondary);
  line-height: var(--blog-line-height-base);
  margin-bottom: var(--blog-spacing-md);
  flex-grow: 1;
}

.post-footer {
  margin-top: auto;
  margin-bottom: var(--blog-spacing-md);
}

.post-tags {
  display: flex;
  gap: var(--blog-spacing-sm);
  margin-bottom: var(--blog-spacing-sm);
  flex-wrap: wrap;
  align-items: center;
}

.tag-more {
  color: var(--blog-text-muted);
  font-size: 0.8rem;
}

.post-author {
  font-size: 0.9rem;
  color: var(--blog-text-muted);
}

.post-author button {
  cursor: pointer;
  transition: color var(--blog-transition-base);
}

.post-author button:hover {
  color: var(--blog-primary);
}

.read-more {
  color: var(--blog-primary);
  font-weight: 500;
  margin-top: var(--blog-spacing-sm);
}

.empty-state {
  text-align: center;
  padding: var(--blog-spacing-3xl) var(--blog-spacing-xl);
  color: var(--blog-text-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--blog-spacing-md);
}

.empty-state button {
  margin-top: var(--blog-spacing-lg);
}

.posts-area {
  min-height: 600px;
  position: relative;
  margin-top: var(--blog-spacing-xl);
}

/* Post filtering transitions */
.posts-fade-move {
  transition: transform 0.6s cubic-bezier(0.55, 0, 0.1, 1);
}

.posts-fade-enter-active {
  transition: all 0.5s ease-out;
  transition-delay: 0.1s;
}

.posts-fade-leave-active {
  transition: all 0.4s ease-in;
  position: absolute;
  z-index: 0;
  pointer-events: none;
  width: 100%;
}

.posts-fade-enter-from {
  opacity: 0;
  transform: scale(0.9) translateY(30px);
}

.posts-fade-leave-to {
  opacity: 0;
  transform: scale(0.9) translateY(-30px);
}

/* Simple fade for empty state */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
