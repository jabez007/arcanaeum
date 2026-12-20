import { computed, readonly } from "vue";
import { createStoredList } from "./stored-list";

const { entries, temporary, update } = createStoredList<string>("arcanaeum.bookmarks", {
  decode: (saved) => saved.filter((value) => typeof value === "string"),
  slugOf: (slug) => slug,
  insert: (current, slug) => [...current, slug],
});
const bookmarks = computed(() => readonly(new Set(entries.value)));

function toggleBookmark(slug: string) {
  update(slug, (previous) => (previous === undefined ? slug : undefined));
}

export function useBookmarks() {
  return { bookmarks, temporary, toggleBookmark };
}
