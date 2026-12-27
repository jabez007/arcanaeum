import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
});
test.after(() => server.close());

const { deal, turnPair, allUpright } = await server.ssrLoadModule("/src/conungeon/cups.ts");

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
