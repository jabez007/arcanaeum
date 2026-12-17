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
const [first, second] = getAllPosts().map((post) => post.slug);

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
