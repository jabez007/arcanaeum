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
/** The bonus cell earns a star, but it has no seal on the pardon. */
export const familiar = {
  lock: "familiar",
  name: "The Familiar",
  path: "/conungeon/familiar",
  // Grimalkin is the witch's cat in Macbeth.
  watchword: "grimalkin",
} as const;
export const everyCell = [...cells, familiar];
export type Lock = (typeof everyCell)[number]["lock"];

/** The false watchword hidden in the other cells. In Irish folklore a changeling replaces a child. */
export const decoy = "changeling";

/** A cell's name marks its star. The other marks are broken seals and the deciphered pardon. */
type Mark = Lock | `${(typeof cells)[number]["lock"]} seal` | "pardon";
const marks: Mark[] = [
  ...cells.flatMap(({ lock }): Mark[] => [lock, `${lock} seal`]),
  familiar.lock,
  "pardon",
];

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

const stars = computed(() =>
  everyCell.map((cell) => cell.lock).filter((lock) => earned.value.includes(lock)),
);
const broken = computed(() =>
  cells.map((cell) => cell.lock).filter((lock) => earned.value.includes(`${lock} seal`)),
);
const unsealed = computed(() => broken.value.length === cells.length);
const pardoned = computed(() => earned.value.includes("pardon"));

const normalize = (phrase: string) => phrase.trim().toLowerCase();
const cellFor = (phrase: string) => everyCell.find((cell) => cell.watchword === normalize(phrase));

/** Where the Spellbook leads for a secret word, or undefined for an ordinary search. */
function passage(phrase: string) {
  if (normalize(phrase) === decoy) return { title: "✧ Follow your familiar", to: familiar.path };
  const cell = cellFor(phrase);
  if (cell === familiar) return { title: "✧ Name the familiar", to: familiar.path };
  return cell && { title: "✧ Break a seal on your pardon", to: "/conungeon/pardon" };
}

/** The watchword also proves the puzzle was solved, perhaps in another browser. */
function speak(phrase: string) {
  const cell = cellFor(phrase);
  if (!cell) return;
  earn(cell.lock);
  if (cell.lock !== familiar.lock) earn(`${cell.lock} seal`);
}

export function usePardon() {
  return {
    stars,
    broken,
    unsealed,
    pardoned,
    temporary,
    passage,
    solve: (lock: Lock) => earn(lock),
    speak,
    decipher: () => earn("pardon"),
  };
}
