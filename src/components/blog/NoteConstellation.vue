<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import type { BlogPostMetadata } from "@/blog/types";
import { everyCell, usePardon } from "@/conungeon/use-pardon";

const props = defineProps<{ posts: BlogPostMetadata[] }>();
const { stars: solved } = usePardon();
// Every note sits at least 30% from the center, or exactly on it when alone. These clear both.
const earned = {
  cups: { left: "50%", top: "64%" },
  channels: { left: "50%", top: "36%" },
  stones: { left: "63%", top: "50%" },
  familiar: { left: "37%", top: "50%" },
};
const own = computed(() => everyCell.filter((cell) => solved.value.includes(cell.lock)));
const route = useRoute();
const router = useRouter();
function select(star: string) {
  router.replace({ query: { ...route.query, star } });
}
const center = computed(
  () => props.posts.find((post) => post.slug === route.query.star) ?? props.posts[0],
);
const stars = computed(() =>
  props.posts.map((post, index) => {
    const angle = (2 * Math.PI * index) / props.posts.length - Math.PI / 2;
    const radius = props.posts.length === 1 ? 0 : index % 2 ? 30 : 40;
    const shared =
      post.frontmatter.tags?.filter((tag) => center.value.frontmatter.tags?.includes(tag)) ?? [];
    return { post, shared, x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
  }),
);
const origin = computed(() => stars.value.find((star) => star.post.slug === center.value.slug)!);
const connected = computed(() =>
  stars.value.filter((star) => star !== origin.value && star.shared.length),
);
</script>
<template>
  <section aria-labelledby="chart">
    <div class="dial">
      <svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#aaa6ce" stroke-width=".16">
        <circle cx="50" cy="50" r="46" />
        <circle cx="50" cy="50" r="44" stroke-dasharray=".2 1.4" stroke-width="1" />
        <circle cx="50" cy="50" r="30" stroke-dasharray="1 2" />
        <ellipse cx="50" cy="50" rx="48" ry="18" transform="rotate(-30 50 50)" />
        <ellipse cx="50" cy="50" rx="48" ry="18" transform="rotate(30 50 50)" />
        <path d="M50 0V100M0 50H100" stroke-dasharray="1 2" />
        <circle
          v-for="n in 74"
          :key="n"
          :cx="(37 * n) % 100"
          :cy="(n * n * 7) % 100"
          :r="n % 6 ? 0.16 : 0.34"
          stroke="none"
          fill="#ecc684"
        />
        <line
          v-for="star in connected"
          :key="star.post.slug"
          :x1="origin.x"
          :y1="origin.y"
          :x2="star.x"
          :y2="star.y"
          stroke="#72efdc"
          stroke-width=".45"
        />
      </svg>
      <button
        v-for="(star, i) in stars"
        :key="star.post.slug"
        :aria-label="star.post.frontmatter.title"
        :title="star.post.frontmatter.title"
        :aria-pressed="star === origin"
        :class="{ lit: star.shared.length }"
        :style="{ left: star.x + '%', top: star.y + '%' }"
        @click="select(star.post.slug)"
      >
        {{ i + 1 }}
      </button>
      <RouterLink
        v-for="cell in own"
        :key="cell.lock"
        class="earned"
        :style="earned[cell.lock]"
        :to="cell.path"
        :aria-label="`Your star for ${cell.name}`"
        :title="`Your star for ${cell.name}`"
      >
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path fill="#ecc684" d="M20 0Q20 20 0 20Q20 20 20 40Q20 20 40 20Q20 20 20 0" />
        </svg>
      </RouterLink>
    </div>
    <div class="legend">
      <h2 id="chart">Constellation</h2>
      <p>Select a star to trace the topics it shares with other notes.</p>
      <p v-if="own.length === 1">
        The bright star near the middle is yours, earned in the Conungeon.
      </p>
      <p v-else-if="own.length">
        The bright stars near the middle are yours, earned in the Conungeon.
      </p>
      <div aria-live="polite">
        <RouterLink :to="{ path: '/blog/' + center.slug, query: $route.query }"
          >{{ center.frontmatter.title }} →</RouterLink
        >
        <p>{{ center.frontmatter.excerpt }}</p>
      </div>
      <ol>
        <li v-for="star in stars" :key="star.post.slug">
          <button @click="select(star.post.slug)" :aria-pressed="star === origin">
            {{ star.post.frontmatter.title }}
          </button>
          <small v-if="star !== origin && star.shared.length">{{ star.shared.join(", ") }}</small>
        </li>
      </ol>
    </div>
  </section>
</template>
<style scoped>
section {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  align-items: center;
  gap: 2rem;
  margin-top: 1.5rem;
}
.dial {
  position: relative;
  background: radial-gradient(#6352a735, transparent 70%);
  width: 100%;
  max-width: 460px;
  margin: auto;
}
svg {
  display: block;
  width: 100%;
}
button {
  color: inherit;
  font: inherit;
  cursor: pointer;
  background: none;
  border: none;
  text-align: left;
}
.dial button {
  position: absolute;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 1px solid #74739d;
  width: clamp(32px, 5vw, 42px);
  aspect-ratio: 1;
  background: var(--arcanaeum-ink);
  text-align: center;
}
.dial .lit {
  color: var(--arcanaeum-mint);
  border-color: currentColor;
}
.dial button[aria-pressed="true"] {
  color: var(--arcanaeum-ink);
  background: var(--arcanaeum-brass);
  box-shadow: 0 0 22px #ecc68496;
}
.earned {
  position: absolute;
  width: clamp(30px, 5vw, 40px);
  margin: 0;
  transform: translate(-50%, -50%);
  filter: drop-shadow(0 0 9px #ecc684b0);
}
.earned:hover {
  background: none;
}
h2 {
  font: 1.6rem var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
}
a {
  display: block;
  color: var(--arcanaeum-mint);
  font-size: 1.22rem;
  margin-top: 1rem;
  padding: 0;
}
ol {
  padding-left: 1.4rem;
  margin-top: 1rem;
}
li {
  padding: 0.25rem 0;
}
button:hover,
button[aria-pressed="true"] {
  color: var(--arcanaeum-brass);
}
small {
  display: block;
  color: var(--arcanaeum-mint);
}
@media (max-width: 720px) {
  section {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
}
</style>
