import { computed, readonly } from "vue";
import { createStoredList } from "./stored-list";

const { entries, temporary, update } = createStoredList("arcanaeum.bookmarks", (saved) =>
  saved.filter((value) => typeof value === "string"),
);
const bookmarks = computed(() => readonly(new Set(entries.value)));

function toggleBookmark(slug: string) {
  update((current) =>
    current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug],
  );
}

export function useBookmarks() {
  return { bookmarks, temporary, toggleBookmark };
}
