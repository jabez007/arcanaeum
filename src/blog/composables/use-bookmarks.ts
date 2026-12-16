import { readonly, ref } from "vue";

const key = "arcanaeum.bookmarks";
const temporary = ref(false);
function readBookmarks(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(saved)) return new Set(saved.filter((value) => typeof value === "string"));
  } catch {
    temporary.value = true;
  }
  return new Set();
}

const bookmarks = ref(readBookmarks());

function toggleBookmark(slug: string) {
  const saved = bookmarks.value;
  if (saved.has(slug)) saved.delete(slug);
  else saved.add(slug);
  try {
    localStorage.setItem(key, JSON.stringify([...saved]));
    temporary.value = false;
  } catch {
    temporary.value = true;
  }
}

export function useBookmarks() {
  return { bookmarks: readonly(bookmarks), temporary: readonly(temporary), toggleBookmark };
}
