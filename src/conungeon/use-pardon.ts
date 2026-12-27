import { computed } from "vue";
import { createStoredList } from "../blog/composables/stored-list";

// The watchwords ship in the public bundle. Finding them there is a fair way to win.
export const cells = [
  { lock: "cups", name: "Three of Cups", path: "/conungeon", watchword: "oddling" },
  {
    lock: "channels",
    name: "Seven Channels",
    path: "/conungeon/channels",
    // Leonhard Euler proved that this puzzle has no fair solution.
    watchword: "leonhard",
  },
  {
    lock: "stones",
    name: "Fifteen Stones",
    path: "/conungeon/stones",
    // William Woolsey Johnson helped prove the same of this one.
    watchword: "woolsey",
  },
] as const;
export type Lock = (typeof cells)[number]["lock"];

const {
  entries: opened,
  temporary,
  update,
} = createStoredList<Lock>("arcanaeum.conungeon", {
  decode: (saved) => cells.map((cell) => cell.lock).filter((lock) => saved.includes(lock)),
  slugOf: (lock) => lock,
  insert: (current, lock) => [...current, lock],
});
const pardoned = computed(() => opened.value.length > 0);

function cellFor(phrase: string) {
  const spoken = phrase.trim().toLowerCase();
  return cells.find((cell) => cell.watchword === spoken);
}

function speak(phrase: string) {
  const lock = cellFor(phrase)?.lock;
  if (lock) update(lock, () => lock);
}

export function usePardon() {
  return { opened, pardoned, temporary, isWatchword: (p: string) => !!cellFor(p), speak };
}
