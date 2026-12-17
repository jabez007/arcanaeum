import { readonly, ref, shallowRef } from "vue";

// Each open tab has its own reactive view of the same browser list.
export function createStoredList<T>(key: string, decode: (entries: unknown[]) => T[]) {
  const entries = shallowRef<T[]>([]);
  const temporary = ref(false);

  function refresh() {
    // A failed write leaves this tab with changes that storage doesn't have.
    if (temporary.value) return;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      entries.value = Array.isArray(saved) ? decode(saved) : [];
    } catch {
      temporary.value = true;
    }
  }

  function update(change: (current: T[]) => T[]) {
    // Storage events can arrive after a click or a pending progress save.
    refresh();
    const next = change(entries.value);
    if (next === entries.value) return;
    entries.value = next;
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
      temporary.value = false;
    } catch {
      temporary.value = true;
    }
  }

  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) refresh();
  }

  refresh();
  window.addEventListener("storage", onStorage);
  import.meta.hot?.dispose(() => window.removeEventListener("storage", onStorage));
  return { entries, temporary: readonly(temporary), update };
}
