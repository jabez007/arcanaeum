import { computed, ref, shallowRef } from "vue";

// Each open tab has its own reactive view of the same browser list.
export function createStoredList<T>(key: string, decode: (entries: unknown[]) => T[]) {
  const entries = shallowRef<T[]>([]);
  const status = ref<"synced" | "read-failed" | "write-pending">("synced");
  const temporary = computed(() => status.value !== "synced");

  function refresh() {
    // A failed write leaves this tab with changes that storage doesn't have.
    if (status.value === "write-pending") return;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      entries.value = Array.isArray(saved) ? decode(saved) : [];
      status.value = "synced";
    } catch {
      status.value = "read-failed";
    }
  }

  function update(change: (current: T[]) => T[]) {
    // Storage events can arrive after a click or a pending progress save.
    refresh();
    const next = change(entries.value);
    if (next === entries.value && status.value !== "write-pending") return;
    entries.value = next;
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
      status.value = "synced";
    } catch {
      status.value = "write-pending";
    }
  }

  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) refresh();
  }

  refresh();
  window.addEventListener("storage", onStorage);
  import.meta.hot?.dispose(() => window.removeEventListener("storage", onStorage));
  return { entries, temporary, update };
}
