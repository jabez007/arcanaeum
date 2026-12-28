import { readonly, ref, shallowRef } from "vue";

type ListOptions<T> = {
  decode: (entries: unknown[]) => T[];
  slugOf: (entry: T) => string;
  insert: (entries: T[], entry: T) => T[];
};

// Each open tab has its own reactive view of the same browser list.
export function createStoredList<T>(key: string, { decode, slugOf, insert }: ListOptions<T>) {
  const entries = shallowRef<T[]>([]);
  const temporary = ref(false);
  // Pending edits can push saved notes off the shelf. Keep the full confirmed list for retries.
  let lastSaved: T[] = [];
  // Keep the intended value per post. An absent value means removal, even on retry.
  const pending = new Map<string, T | undefined>();

  function apply(list: T[], slug: string, value: T | undefined) {
    if (value !== undefined && list.includes(value)) return list;
    const rest = list.filter((entry) => slugOf(entry) !== slug);
    return value === undefined ? rest : insert(rest, value);
  }

  /** Blocked storage may still hold a good list, so writes must wait. Invalid text can be replaced. */
  function read(): "read" | "invalid" | "blocked" {
    let text: string | null;
    try {
      text = localStorage.getItem(key);
    } catch {
      return "blocked";
    }
    try {
      const saved: unknown = JSON.parse(text ?? "[]");
      lastSaved = Array.isArray(saved) ? decode(saved) : [];
      return "read";
    } catch {
      // Keep the list this tab last read, so the next write restores it.
      return "invalid";
    }
  }

  function refresh(result = read()) {
    let current = lastSaved;
    for (const [slug, value] of pending) current = apply(current, slug, value);
    entries.value = current;
    temporary.value = result !== "read" || pending.size > 0;
  }

  function persist() {
    try {
      if (entries.value.length) localStorage.setItem(key, JSON.stringify(entries.value));
      else localStorage.removeItem(key);
      lastSaved = entries.value;
      pending.clear();
      temporary.value = false;
    } catch {
      temporary.value = true;
    }
  }

  function update(slug: string, change: (previous: T | undefined) => T | undefined) {
    const result = read();
    const previous = pending.has(slug)
      ? pending.get(slug)
      : lastSaved.find((entry) => slugOf(entry) === slug);
    const next = change(previous);
    // When a read fails, even an apparently absent note may still need removal.
    // After invalid text, an unchanged note still needs a write to repair the list.
    if (result !== "read" || next !== previous) {
      // Reinsert so repeated progress updates retain their most recent order.
      pending.delete(slug);
      pending.set(slug, next);
    }
    refresh(result);
    if (result !== "blocked" && pending.size) persist();
  }

  function clear() {
    const result = read();
    // Discard pending additions, including any pushed off the limited history shelf.
    if (result === "blocked") {
      for (const slug of pending.keys()) pending.set(slug, undefined);
    } else {
      pending.clear();
    }
    for (const entry of lastSaved) pending.set(slugOf(entry), undefined);
    refresh(result);
    if (result !== "blocked") persist();
  }

  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) refresh();
  }

  refresh();
  window.addEventListener("storage", onStorage);
  import.meta.hot?.dispose(() => window.removeEventListener("storage", onStorage));
  return { entries, temporary: readonly(temporary), update, clear };
}
