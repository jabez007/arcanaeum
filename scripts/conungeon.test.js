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
const { cells, usePardon } = await server.ssrLoadModule("/src/conungeon/use-pardon.ts");
const { deal, turnPair, allUpright } = await server.ssrLoadModule("/src/conungeon/cups.ts");

const { carve, touch, follow, lift, allLit } = await server.ssrLoadModule(
  "/src/conungeon/channels.ts",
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

function reload(saved) {
  storage.clear();
  if (saved) storage.set("arcanaeum.conungeon", saved);
  window.dispatchEvent(Object.assign(new Event("storage"), { key: null }));
}

test("saying the watchword earns a pardon that is saved once in this browser", () => {
  reload();
  const { pardoned, opened, speak } = usePardon();
  const [cups, channels] = cells;
  assert.equal(pardoned.value, false);
  speak(`  ${cups.watchword.toUpperCase()} `);
  speak(cups.watchword);
  assert.equal(pardoned.value, true);
  assert.deepEqual(JSON.parse(storage.get("arcanaeum.conungeon")), ["cups"]);
  speak(channels.watchword);
  assert.deepEqual(opened.value, ["cups", "channels"]);
  assert.deepEqual(JSON.parse(storage.get("arcanaeum.conungeon")), ["cups", "channels"]);
});

test("ordinary Spellbook searches never earn a pardon", () => {
  reload();
  const { pardoned, isWatchword, speak } = usePardon();
  for (const phrase of ["", "cups", "constructor", "linux", "lodestar"]) {
    assert.equal(isWatchword(phrase), false);
    speak(phrase);
  }
  assert.equal(pardoned.value, false);
});

test("a saved pardon returns after a reload and unknown locks are ignored", () => {
  const { pardoned } = usePardon();
  reload('["cups"]');
  assert.equal(pardoned.value, true);
  reload('["constructor", "swords", 7]');
  assert.equal(pardoned.value, false);
});
