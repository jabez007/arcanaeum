import { computed, readonly, ref } from "vue";
import { getAllPosts } from "../utils/blog-loader";

type Position = { slug: string; fraction: number };
const key = "arcanaeum.reading";
const posts = getAllPosts();
const temporary = ref(false);
const limit = 3;
function read(): Position[] {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(entries)) {
      return entries
        .filter(
          (item) =>
            item &&
            posts.some((p) => p.slug === item.slug) &&
            Number.isFinite(item.fraction) &&
            item.fraction > 0 &&
            item.fraction < 1,
        )
        .slice(0, limit);
    }
  } catch {
    temporary.value = true;
  }
  return [];
}

const positions = ref(read());
const unfinished = computed(() =>
  positions.value.map((entry) => ({
    ...entry,
    post: posts.find((post) => post.slug === entry.slug)!,
  })),
);

function save(entries: Position[]) {
  positions.value = entries;
  try {
    if (entries.length) localStorage.setItem(key, JSON.stringify(entries));
    else localStorage.removeItem(key);
    temporary.value = false;
  } catch {
    temporary.value = true;
  }
}

function remember(slug: string, fraction: number) {
  const rest = positions.value.filter((entry) => entry.slug !== slug);
  if (fraction >= 1) {
    if (rest.length !== positions.value.length) save(rest);
  } else if (fraction > 0) {
    save([{ slug, fraction }, ...rest].slice(0, limit));
  }
}

export function useReadingHistory() {
  return {
    unfinished,
    temporary: readonly(temporary),
    remember,
    clear: () => save([]),
    position: (slug: string) => positions.value.find((entry) => entry.slug === slug)?.fraction,
  };
}
