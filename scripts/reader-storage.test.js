import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

// Load the same TypeScript composables and generated post index as the browser.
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
const { useBookmarks } = await server.ssrLoadModule("/src/blog/composables/use-bookmarks.ts");
const { useReadingHistory } = await server.ssrLoadModule(
  "/src/blog/composables/use-reading-history.ts",
);
const { getAllPosts } = await server.ssrLoadModule("/src/blog/utils/blog-loader.ts");
const [first, second, third, fourth, fifth] = getAllPosts().map((post) => post.slug);

test.beforeEach(() => {
  storage.clear();
  window.dispatchEvent(Object.assign(new Event("storage"), { key: null }));
});

test("bookmark changes include writes from another tab before its storage event arrives", () => {
  const { toggleBookmark, bookmarks } = useBookmarks();
  const key = "arcanaeum.bookmarks";
  storage.set(key, JSON.stringify([first]));
  toggleBookmark(second);
  assert.deepEqual(JSON.parse(storage.get(key)), [first, second]);
  storage.delete(key);
  window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(bookmarks.value.size, 0);
});

test("a storage event restores bookmarks after another tab repairs invalid JSON", () => {
  const { bookmarks, temporary } = useBookmarks();
  const key = "arcanaeum.bookmarks";
  storage.set(key, "{");
  window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(temporary.value, true);

  storage.set(key, JSON.stringify([first]));
  window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(temporary.value, false);
  assert.ok(bookmarks.value.has(first));
});

test("a bookmark toggle reads repaired data even before the next storage event", () => {
  const { toggleBookmark, temporary } = useBookmarks();
  const key = "arcanaeum.bookmarks";
  storage.set(key, "{");
  window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(temporary.value, true);

  storage.set(key, JSON.stringify([first]));
  toggleBookmark(second);
  assert.deepEqual(JSON.parse(storage.get(key)), [first, second]);
  assert.equal(temporary.value, false);
});

test("the next bookmark replaces invalid JSON and keeps the ones this tab last read", () => {
  const { toggleBookmark, temporary } = useBookmarks();
  const key = "arcanaeum.bookmarks";
  toggleBookmark(first);
  storage.set(key, "{");
  toggleBookmark(second);
  assert.deepEqual(JSON.parse(storage.get(key)), [first, second]);
  assert.equal(temporary.value, false);
});

test("clearing the reading history also removes invalid JSON", () => {
  const { clear, temporary } = useReadingHistory();
  const key = "arcanaeum.reading";
  storage.set(key, "{");
  clear();
  assert.equal(storage.has(key), false);
  assert.equal(temporary.value, false);
});

test("recording progress after another tab clears history cannot restore old notes", () => {
  const { remember, unfinished } = useReadingHistory();
  const key = "arcanaeum.reading";
  remember(first, 0.4);
  storage.delete(key);
  remember(second, 0.3);
  assert.deepEqual(JSON.parse(storage.get(key)), [{ slug: second, fraction: 0.3 }]);
  storage.clear();
  window.dispatchEvent(Object.assign(new Event("storage"), { key: null }));
  assert.equal(unfinished.value.length, 0);
});

test("returning to the top removes only the current note from resume links", () => {
  const { remember, position } = useReadingHistory();
  remember(first, 0.4);
  remember(second, 0.5);
  remember(first, 0);
  assert.equal(position(first), undefined);
  assert.equal(position(second), 0.5);
  assert.deepEqual(JSON.parse(storage.get("arcanaeum.reading")), [{ slug: second, fraction: 0.5 }]);
});

test("a failed clear leaves history temporary until the user retries", (t) => {
  const { remember, clear, unfinished, temporary } = useReadingHistory();
  remember(first, 0.5);
  t.mock.method(
    localStorage,
    "removeItem",
    () => {
      throw new Error("Storage unavailable");
    },
    { times: 1 },
  );
  clear();
  assert.equal(unfinished.value.length, 0);
  assert.equal(temporary.value, true);
  assert.ok(storage.has("arcanaeum.reading"));
  clear();
  assert.equal(temporary.value, false);
  assert.equal(storage.has("arcanaeum.reading"), false);
});

test("returning to the title retries a failed removal until it succeeds", (t) => {
  const { remember, position, temporary } = useReadingHistory();
  const key = "arcanaeum.reading";
  remember(first, 0.5);
  const remove = t.mock.method(localStorage, "removeItem");
  remove.mock.mockImplementationOnce(() => {
    throw new Error("Storage unavailable");
  });
  remember(first, 0);
  assert.equal(temporary.value, true);
  assert.ok(storage.has(key));
  window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(position(first), undefined);

  remember(first, 0);
  assert.equal(storage.has(key), false);
  assert.equal(temporary.value, false);
  remember(first, 0);
  assert.equal(remove.mock.callCount(), 2);
});

test("retrying a removal preserves progress saved by another tab", (t) => {
  const { remember, position, temporary } = useReadingHistory();
  const key = "arcanaeum.reading";
  remember(first, 0.5);
  t.mock.method(localStorage, "removeItem").mock.mockImplementationOnce(() => {
    throw new Error("Storage unavailable");
  });
  remember(first, 0);
  assert.equal(temporary.value, true);

  const other = { slug: second, fraction: 0.4 };
  storage.set(key, JSON.stringify([other, ...JSON.parse(storage.get(key))]));
  window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(position(first), undefined);
  assert.equal(position(second), 0.4);
  assert.equal(temporary.value, true);
  remember(first, 0);
  assert.deepEqual(JSON.parse(storage.get(key) ?? "[]"), [other]);
  assert.equal(position(second), 0.4);
  assert.equal(temporary.value, false);
});

test("removing a note beyond the three visible notes cancels its pending progress", (t) => {
  const { remember, position, temporary } = useReadingHistory();
  const write = t.mock.method(localStorage, "setItem", () => {
    throw new Error("Storage unavailable");
  });
  for (const slug of [first, second, third, fourth]) remember(slug, 0.5);
  assert.equal(position(first), undefined);
  assert.equal(temporary.value, true);

  remember(first, 0);
  remember(fourth, 1);
  write.mock.restore();
  remember(third, 0.6);

  assert.equal(temporary.value, false);
  assert.deepEqual(JSON.parse(storage.get("arcanaeum.reading")), [
    { slug: third, fraction: 0.6 },
    { slug: second, fraction: 0.5 },
  ]);
});

for (const method of ["setItem", "getItem"]) {
  test(`removing a saved note hidden by pending progress survives ${method} failures`, (t) => {
    const { remember, position, temporary } = useReadingHistory();
    for (const slug of [first, second, third]) remember(slug, 0.5);
    const failure = t.mock.method(localStorage, method, () => {
      throw new Error("Storage unavailable");
    });
    remember(fourth, 0.4);
    assert.equal(position(first), undefined);
    assert.equal(temporary.value, true);

    remember(first, 0);
    remember(fourth, 1);
    failure.mock.restore();
    remember(third, 0.6);

    assert.equal(temporary.value, false);
    assert.equal(position(first), undefined);
    assert.deepEqual(JSON.parse(storage.get("arcanaeum.reading")), [
      { slug: third, fraction: 0.6 },
      { slug: second, fraction: 0.5 },
    ]);
    const synced = t.mock.method(localStorage, "setItem");
    remember(first, 0);
    assert.equal(synced.mock.callCount(), 0);
  });
}

test("a failed clear also drops unsaved progress beyond the three visible notes", (t) => {
  const { remember, clear, unfinished } = useReadingHistory();
  const key = "arcanaeum.reading";
  const fail = () => {
    throw new Error("Storage unavailable");
  };
  t.mock.method(localStorage, "setItem", fail, { times: 4 });
  t.mock.method(localStorage, "removeItem", fail, { times: 1 });
  for (const { slug } of getAllPosts().slice(0, 4)) remember(slug, 0.5);
  assert.equal(unfinished.value.length, 3);
  clear();
  window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  const afterRefresh = unfinished.value.length;
  clear();
  assert.equal(afterRefresh, 0);
});

test("clearing unreadable history also removes saved notes hidden by a failed write", (t) => {
  const { remember, clear, unfinished, temporary } = useReadingHistory();
  const key = "arcanaeum.reading";
  for (const slug of [first, second, third]) remember(slug, 0.5);
  const fail = () => {
    throw new Error("Storage unavailable");
  };
  t.mock.method(localStorage, "setItem", fail, { times: 1 });
  remember(fourth, 0.4);
  assert.deepEqual(
    unfinished.value.map((note) => note.slug),
    [fourth, third, second],
  );

  t.mock.method(localStorage, "getItem", fail, { times: 1 });
  clear();
  assert.equal(temporary.value, true);
  assert.equal(unfinished.value.length, 0);
  window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(unfinished.value.length, 0);

  const other = { slug: fifth, fraction: 0.3 };
  storage.set(key, JSON.stringify([other, { slug: first, fraction: 0.5 }]));
  remember(fourth, 0.6);
  assert.deepEqual(JSON.parse(storage.get(key)), [{ slug: fourth, fraction: 0.6 }, other]);
  assert.equal(temporary.value, false);
});

test("canceling progress while reads fail reveals the last saved note it displaced", (t) => {
  const { remember, position, temporary } = useReadingHistory();
  for (const slug of [first, second, third]) remember(slug, 0.5);
  const read = t.mock.method(localStorage, "getItem", () => {
    throw new Error("Storage unavailable");
  });
  remember(fourth, 0.4);
  assert.equal(position(first), undefined);
  remember(fourth, 1);
  assert.equal(position(first), 0.5);
  assert.equal(position(third), 0.5);
  assert.equal(temporary.value, true);
  read.mock.restore();
  remember(second, 0.6);
  assert.equal(temporary.value, false);
});

test("an unreadable list defers writes until the pending edit can be merged", (t) => {
  const { toggleBookmark, bookmarks, temporary } = useBookmarks();
  const key = "arcanaeum.bookmarks";
  storage.set(key, JSON.stringify([second]));
  t.mock.method(localStorage, "getItem").mock.mockImplementationOnce(() => {
    throw new Error("Storage unavailable");
  });
  toggleBookmark(first);
  assert.ok(bookmarks.value.has(first));
  assert.equal(temporary.value, true);
  assert.deepEqual(JSON.parse(storage.get(key)), [second]);
  toggleBookmark(third);
  assert.deepEqual(JSON.parse(storage.get(key)), [second, first, third]);
});

test("pending progress uses the latest fraction and respects another tab's deletion", (t) => {
  const { remember } = useReadingHistory();
  const key = "arcanaeum.reading";
  remember(first, 0.5);
  t.mock.method(
    localStorage,
    "setItem",
    () => {
      throw new Error("Storage unavailable");
    },
    { times: 2 },
  );
  remember(second, 0.2);
  remember(second, 0.6);
  storage.delete(key);
  remember(third, 0.3);
  assert.deepEqual(JSON.parse(storage.get(key)), [
    { slug: third, fraction: 0.3 },
    { slug: second, fraction: 0.6 },
  ]);
});

test("retrying a bookmark addition keeps other tabs' bookmarks without toggling twice", (t) => {
  const { toggleBookmark } = useBookmarks();
  const key = "arcanaeum.bookmarks";
  t.mock.method(localStorage, "setItem").mock.mockImplementationOnce(() => {
    throw new Error("Storage unavailable");
  });
  toggleBookmark(first);
  storage.set(key, JSON.stringify([first, second]));
  toggleBookmark(third);
  assert.deepEqual(JSON.parse(storage.get(key)), [first, second, third]);
});

test("failed bookmark writes keep earlier changes in this tab", (t) => {
  t.mock.method(localStorage, "setItem", () => {
    throw new Error("Storage full");
  });
  const { toggleBookmark, bookmarks, temporary } = useBookmarks();
  toggleBookmark(first);
  toggleBookmark(second);
  assert.equal(temporary.value, true);
  assert.ok(bookmarks.value.has(first) && bookmarks.value.has(second));
});
