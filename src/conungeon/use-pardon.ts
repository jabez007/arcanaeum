import { computed } from "vue";
import { createStoredList } from "../blog/composables/stored-list";

// These ship in the public bundle. Finding them there is a fair way to win.
const watchwords: Record<string, string> = { cups: "oddling" };

function isLock(value: unknown): value is string {
  return typeof value === "string" && Object.keys(watchwords).includes(value);
}

const {
  entries: opened,
  temporary,
  update,
} = createStoredList<string>("arcanaeum.conungeon", {
  decode: (saved) => saved.filter(isLock),
  slugOf: (lock) => lock,
  insert: (current, lock) => [...current, lock],
});
const pardoned = computed(() => opened.value.length > 0);

function lockFor(phrase: string) {
  const spoken = phrase.trim().toLowerCase();
  return Object.keys(watchwords).find((lock) => watchwords[lock] === spoken);
}

function speak(phrase: string) {
  const lock = lockFor(phrase);
  if (lock) update(lock, () => lock);
}

export function usePardon() {
  return { pardoned, temporary, watchwords, isWatchword: (p: string) => !!lockFor(p), speak };
}
