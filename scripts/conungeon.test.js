import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
});
test.after(() => server.close());

const storage = new Map();
globalThis.window = new EventTarget();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  },
});
const { cells, decoy, familiar, usePardon } = await server.ssrLoadModule(
  "/src/conungeon/use-pardon.ts",
);
const { key, sealed, pardon, read } = await server.ssrLoadModule("/src/conungeon/letter.ts");
const { deal, turnPair, allUpright } = await server.ssrLoadModule("/src/conungeon/cups.ts");

const { carve, touch, follow, lift, allLit } = await server.ssrLoadModule(
  "/src/conungeon/channels.ts",
);

const { start, slide, misplaced, parseBoard } = await server.ssrLoadModule(
  "/src/conungeon/stones.ts",
);

for (const reversed of [0, 1, 2]) {
  test(`turning pairs can never free a visitor when card ${reversed} is reversed`, () => {
    const seen = new Set();
    const waiting = [deal(reversed)];
    while (waiting.length) {
      const cups = waiting.pop();
      const key = JSON.stringify(cups);
      if (seen.has(key)) continue;
      seen.add(key);
      assert.equal(allUpright(cups), false);
      for (const [first, second] of [
        [0, 1],
        [0, 2],
        [1, 2],
      ]) {
        const next = structuredClone(cups);
        turnPair(next, first, second);
        waiting.push(next);
      }
    }
    assert.equal(seen.size, 4);
  });

  test(`turning card ${reversed} alone frees the visitor`, () => {
    const cups = deal(reversed);
    cups[reversed].upright = true;
    assert.equal(allUpright(cups), true);
  });
}

test("choosing the same card twice does not turn it alone", () => {
  const cups = deal(1);
  turnPair(cups, 1, 1);
  assert.equal(allUpright(cups), false);
});

test("a random deal always starts with one reversed card", () => {
  for (let i = 0; i < 100; i += 1) {
    assert.equal(deal().filter((cup) => !cup.upright).length, 1);
  }
});

/** Every tablet a visitor can reach from here without lifting a hand. */
function reachable(start) {
  const seen = new Map();
  const waiting = [start];
  while (waiting.length) {
    const tablet = waiting.pop();
    const key = JSON.stringify(tablet);
    if (seen.has(key)) continue;
    seen.set(key, tablet);
    for (const index of tablet.channels.keys()) {
      const next = structuredClone(tablet);
      if (follow(next, index)) waiting.push(next);
    }
  }
  return [...seen.values()];
}

for (const stone of ["North", "West", "East", "South"]) {
  test(`no unbroken path from the ${stone} stone lights all seven channels`, () => {
    const tablet = carve();
    touch(tablet, stone);
    const reached = reachable(tablet);
    // 16 possible sets of lit channels for each of the 4 stones a path can end on.
    assert.equal(reached.length, 64);
    assert.equal(reached.some(allLit), false);
  });
}

test("the route in the last hint lights all seven channels with one lift", () => {
  const tablet = carve();
  touch(tablet, "North");
  for (const index of [0, 1, 2, 3, 4, 5]) assert.equal(follow(tablet, index), true);
  assert.equal(tablet.hand, "West");
  assert.equal(allLit(tablet), false);
  lift(tablet);
  touch(tablet, "East");
  assert.equal(follow(tablet, 6), true);
  assert.equal(allLit(tablet), true);
});

test("a hand can only follow channels that meet its stone and cannot jump to another", () => {
  const tablet = carve();
  assert.equal(follow(tablet, 0), false);
  touch(tablet, "South");
  touch(tablet, "North");
  assert.equal(tablet.hand, "South");
  assert.equal(follow(tablet, 0), false);
  assert.equal(
    tablet.channels.some((channel) => channel.lit),
    false,
  );
});

test("crossing a lit channel puts it out", () => {
  const tablet = carve();
  touch(tablet, "North");
  follow(tablet, 4);
  follow(tablet, 4);
  assert.equal(tablet.channels[4].lit, false);
  assert.equal(tablet.hand, "North");
});

const ordered = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];

/** Slides can never change this value, so boards that disagree cannot reach each other. */
function parity(board) {
  let inversions = 0;
  for (let i = 0; i < 16; i += 1) {
    for (let j = i + 1; j < 16; j += 1) if (board[i] > board[j]) inversions += 1;
  }
  const gap = board.indexOf(0);
  return (inversions + Math.floor(gap / 4) + (gap % 4)) % 2;
}

test("no number of slides can put the fifteen stones in order", () => {
  assert.notEqual(parity(start), parity(ordered));
  // Try every slide with the gap in each square, over 15 arrangements of the stones.
  let slides = 0;
  for (let turn = 0; turn < 15; turn += 1) {
    const stones = ordered.slice(0, 15);
    stones.push(...stones.splice(0, turn));
    for (let gap = 0; gap < 16; gap += 1) {
      const board = stones.toSpliced(gap, 0, 0);
      for (const move of stones.map((stone) => slide(board, stone)).filter(Boolean)) {
        assert.equal(parity(move), parity(board));
        slides += 1;
      }
    }
  }
  // A 4 by 4 grid has 24 neighboring pairs, and each works in both directions.
  assert.equal(slides, 15 * 48);
});

test("only a stone beside the gap can slide, and rows do not wrap", () => {
  assert.deepEqual(slide(start, 14), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 0, 14]);
  assert.equal(slide(start, 11), undefined);
  assert.equal(slide(start, 1), undefined);
  const gapAtRowStart = [1, 2, 3, 4, 0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14];
  assert.equal(slide(gapAtRowStart, 4), undefined);
});

test("swapping the last two saved stones puts the tablet in order", () => {
  assert.equal(misplaced(start), 2);
  assert.equal(misplaced(parseBoard(JSON.stringify(start).replace("15,14", "14,15"))), 0);
});

test("a saved tablet that is not one of each stone is refused", () => {
  assert.deepEqual(parseBoard(JSON.stringify(start)), start);
  for (const text of [
    "",
    "null",
    "{}",
    "[1,2,3",
    "[]",
    JSON.stringify(ordered.slice(0, 15)),
    JSON.stringify([...ordered, 0]),
    JSON.stringify(ordered.map((stone) => stone || 15)),
    JSON.stringify(ordered.map(String)),
  ]) {
    assert.equal(parseBoard(text), undefined, text);
  }
});

function reload(saved) {
  storage.clear();
  if (saved) storage.set("arcanaeum.conungeon", saved);
  window.dispatchEvent(Object.assign(new Event("storage"), { key: null }));
}

function saved() {
  return JSON.parse(storage.get("arcanaeum.conungeon") ?? "[]");
}

test("solving a puzzle earns its star but leaves the seal whole", () => {
  reload();
  const { stars, broken, solve } = usePardon();
  solve("channels");
  solve("channels");
  assert.deepEqual(stars.value, ["channels"]);
  assert.deepEqual(broken.value, []);
  assert.deepEqual(saved(), ["channels"]);
});

test("a watchword breaks one seal and brings its star, once", () => {
  reload();
  const { stars, broken, speak } = usePardon();
  speak(`  ${cells[0].watchword.toUpperCase()} `);
  speak(cells[0].watchword);
  assert.deepEqual(stars.value, ["cups"]);
  assert.deepEqual(broken.value, ["cups"]);
  assert.deepEqual(saved(), ["cups", "cups seal"]);
});

test("all three watchwords open the letter, and only deciphering it pardons", () => {
  reload();
  const { unsealed, pardoned, speak, decipher } = usePardon();
  for (const { watchword } of cells.toReversed()) {
    assert.equal(unsealed.value, false);
    speak(watchword);
  }
  assert.equal(unsealed.value, true);
  assert.equal(pardoned.value, false);
  decipher();
  assert.equal(pardoned.value, true);
});

test("ordinary Spellbook searches never break a seal", () => {
  reload();
  const { stars, broken, passage, speak } = usePardon();
  for (const phrase of ["", "cups", "constructor", "linux", "lodestar", key]) {
    assert.equal(passage(phrase), undefined);
    speak(phrase);
  }
  assert.deepEqual([...stars.value, ...broken.value], []);
});

test("the false watchword leads to the familiar and earns nothing", () => {
  reload();
  const { stars, broken, passage, speak } = usePardon();
  assert.equal(passage(` ${decoy.toUpperCase()} `).to, familiar.path);
  speak(decoy);
  assert.deepEqual([...stars.value, ...broken.value], []);
  assert.equal(passage(cells[0].watchword).to, "/conungeon/pardon");
});

test("naming the familiar earns a star and does not count toward the pardon", () => {
  reload();
  const { stars, broken, unsealed, passage, speak } = usePardon();
  assert.equal(passage(familiar.watchword).to, familiar.path);
  speak(familiar.watchword);
  speak(cells[0].watchword);
  speak(cells[1].watchword);
  assert.deepEqual(stars.value, ["cups", "channels", "familiar"]);
  assert.deepEqual(broken.value, ["cups", "channels"]);
  assert.equal(unsealed.value, false);
  assert.equal(key.includes(familiar.watchword), false);
});

test("a watchword is saved over invalid JSON, and saying it again repairs the save", () => {
  reload();
  reload("{");
  const { broken, temporary, speak } = usePardon();
  assert.equal(temporary.value, true);
  for (let time = 0; time < 2; time++) {
    speak(cells[0].watchword);
    assert.deepEqual(broken.value, ["cups"]);
    assert.deepEqual([...saved()].sort(), ["cups", "cups seal"]);
    assert.equal(temporary.value, false);
    storage.set("arcanaeum.conungeon", "{");
  }
});

test("saved progress returns after a reload and unknown marks are ignored", () => {
  const { stars, broken, pardoned } = usePardon();
  reload('["cups", "stones seal", "pardon"]');
  assert.deepEqual(stars.value, ["cups"]);
  assert.deepEqual(broken.value, ["stones"]);
  assert.equal(pardoned.value, true);
  reload('["constructor", "swords", "swords seal", 7]');
  assert.deepEqual([...stars.value, ...broken.value], []);
  assert.equal(pardoned.value, false);
});

test("the sealed letter shows only numbers, and the pardon only plain characters", () => {
  assert.ok(sealed.every((number) => number > 126));
  assert.match(pardon, /^The prisoner [ -~]+$/);
  assert.deepEqual(read(sealed), sealed.map(String));
});

test("the spell in the last hint deciphers the letter, and running it twice does not", () => {
  const conungeon = { letter: [...sealed], key: "oddling" + "leonhard" + "woolsey" };
  const spell = () =>
    conungeon.letter.map(
      (number, i) => number - conungeon.key.charCodeAt(i % conungeon.key.length),
    );
  conungeon.letter = spell();
  assert.equal(read(conungeon.letter).join(""), pardon);
  conungeon.letter = spell();
  assert.notEqual(read(conungeon.letter).join(""), pardon);
});

test("an answer counts as codes, characters or one string, and junk is not fatal", () => {
  const codes = [...pardon].map((character) => character.charCodeAt(0));
  for (const copy of [codes, [...pardon], pardon]) assert.equal(read(copy).join(""), pardon);
  for (const junk of [undefined, null, 7, {}]) assert.deepEqual(read(junk), []);
  assert.deepEqual(read([Number.NaN, -3, undefined, 65]), ["NaN", "-3", "undefined", "A"]);
});
