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

/** A cell's name marks its star. The other marks are broken seals and the deciphered pardon. */
type Mark = Lock | `${Lock} seal` | "pardon";
const marks: Mark[] = [...cells.flatMap(({ lock }): Mark[] => [lock, `${lock} seal`]), "pardon"];

const {
  entries: earned,
  temporary,
  update,
} = createStoredList<Mark>("arcanaeum.conungeon", {
  decode: (saved) => marks.filter((mark) => saved.includes(mark)),
  slugOf: (mark) => mark,
  insert: (current, mark) => [...current, mark],
});
const earn = (mark: Mark) => update(mark, () => mark);

const locks = cells.map((cell) => cell.lock);
const stars = computed(() => locks.filter((lock) => earned.value.includes(lock)));
const broken = computed(() => locks.filter((lock) => earned.value.includes(`${lock} seal`)));
const unsealed = computed(() => broken.value.length === cells.length);
const pardoned = computed(() => earned.value.includes("pardon"));

function cellFor(phrase: string) {
  const spoken = phrase.trim().toLowerCase();
  return cells.find((cell) => cell.watchword === spoken);
}

/** Break a seal. The watchword also proves the puzzle was solved, perhaps in another browser. */
function speak(phrase: string) {
  const lock = cellFor(phrase)?.lock;
  if (!lock) return;
  earn(lock);
  earn(`${lock} seal`);
}

export function usePardon() {
  return {
    stars,
    broken,
    unsealed,
    pardoned,
    temporary,
    isWatchword: (phrase: string) => !!cellFor(phrase),
    solve: (lock: Lock) => earn(lock),
    speak,
    decipher: () => earn("pardon"),
  };
}
