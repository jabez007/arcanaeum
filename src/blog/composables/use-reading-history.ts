import { computed } from "vue";
import { getAllPosts } from "../utils/blog-loader";
import { createStoredList } from "./stored-list";

type Position = { slug: string; fraction: number };
const posts = getAllPosts();
const limit = 3;

function isPosition(item: unknown): item is Position {
  return (
    typeof item === "object" &&
    item !== null &&
    "slug" in item &&
    posts.some((p) => p.slug === item.slug) &&
    "fraction" in item &&
    typeof item.fraction === "number" &&
    item.fraction > 0 &&
    item.fraction < 1
  );
}

const {
  entries: positions,
  temporary,
  update,
  clear,
} = createStoredList<Position>("arcanaeum.reading", {
  decode: (saved) => saved.filter(isPosition).slice(0, limit),
  slugOf: (entry) => entry.slug,
  insert: (current, entry) => [entry, ...current].slice(0, limit),
});
const unfinished = computed(() =>
  positions.value.map((entry) => ({
    ...entry,
    post: posts.find((post) => post.slug === entry.slug)!,
  })),
);

function remember(slug: string, fraction: number) {
  if (!Number.isFinite(fraction) || fraction < 0) return;
  update(slug, () => (fraction === 0 || fraction >= 1 ? undefined : { slug, fraction }));
}

export function useReadingHistory() {
  return {
    unfinished,
    temporary,
    remember,
    clear,
    position: (slug: string) => positions.value.find((entry) => entry.slug === slug)?.fraction,
  };
}
