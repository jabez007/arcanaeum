import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { chromium, firefox } from "playwright";
import { build, preview } from "vite";

// Test the production build, because its styles and markup are what hide the notes from visitors.
const outDir = await mkdtemp(join(tmpdir(), "arcanaeum-"));
await build({ logLevel: "error", build: { outDir, emptyOutDir: true } });
const server = await preview({ build: { outDir }, preview: { host: "127.0.0.1", port: 0 } });
const { port } = server.httpServer.address();
const origin = `http://127.0.0.1:${port}`;
test.after(async () => {
  await server.close();
  await rm(outDir, { recursive: true });
});

const cells = ["/conungeon", "/conungeon/channels", "/conungeon/stones"];
const decoy = /watchword for this cell is changeling/;
const trueName = /true name is Grimalkin/;

for (const engine of [chromium, firefox]) {
  test(`hidden notes in ${engine.name()}`, async (t) => {
    const browser = await engine.launch();
    t.after(() => browser.close());

    async function visit(path, earned = []) {
      const context = await browser.newContext({
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      await context.route(
        (url) => url.origin !== origin,
        (route) => route.abort(),
      );
      const page = await context.newPage();
      await page.goto(origin);
      await page.evaluate((marks) => {
        localStorage.setItem("arcanaeum.conungeon", JSON.stringify(marks));
      }, earned);
      await open(page, path);
      return page;
    }

    /** Load the path from scratch, as a returning visitor would. */
    async function open(page, path) {
      await page.goto(`${origin}/#${path}`);
      await page.reload();
      await page.locator("h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
    }

    async function say(page, phrase) {
      await page.getByRole("button", { name: "Open spellbook" }).click();
      await page.getByLabel("Find a page or field note").fill(phrase);
      await page.keyboard.press("Enter");
      await page.getByRole("dialog").waitFor({ state: "hidden" });
    }

    const saved = (page) =>
      page.evaluate(() => JSON.parse(localStorage.getItem("arcanaeum.conungeon") ?? "[]"));

    async function copyWholePage(page) {
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.press("ControlOrMeta+c");
      await page.evaluate(() => {
        const box = document.createElement("textarea");
        box.id = "paste";
        document.body.append(box);
        box.focus();
      });
      await page.keyboard.press("ControlOrMeta+v");
      return page.locator("#paste").inputValue();
    }

    for (const [path, note] of [
      ...cells.map((cell) => [cell, decoy]),
      ["/conungeon/familiar", trueName],
    ]) {
      await t.test(`${path} hides its note from people but not from page text`, async () => {
        const page = await visit(path);
        const whisper = page.locator(".whisper");
        assert.match(await whisper.textContent(), note);
        assert.match(await page.evaluate(() => document.body.innerText), note);

        assert.doesNotMatch(await page.locator("body").ariaSnapshot(), note);
        if (engine === chromium) {
          const devtools = await page.context().newCDPSession(page);
          const { nodes } = await devtools.send("Accessibility.getFullAXTree");
          const spoken = nodes.filter((node) => !node.ignored).map((node) => node.name?.value);
          assert.ok(spoken.length > 20);
          assert.doesNotMatch(spoken.join("\n"), note);
        }

        assert.match(await copyWholePage(page), note);
      });

      await t.test(`${path} looks the same with its note removed`, async () => {
        const page = await visit(path);
        // The deal is random, so compare two pictures of one visit.
        const before = await page.screenshot({ fullPage: true });
        await page.evaluate(() => document.querySelector(".whisper").remove());
        const after = await page.screenshot({ fullPage: true });
        assert.ok(before.equals(after));
      });
    }

    await t.test("the false watchword opens the Familiar's Cell and earns nothing", async () => {
      const page = await visit("/conungeon");
      await say(page, "changeling");
      await page.getByRole("heading", { name: "The Familiar's Cell" }).waitFor();
      assert.deepEqual(await saved(page), []);
    });

    await t.test("naming the familiar earns a star and breaks no seal", async () => {
      const page = await visit("/conungeon/familiar");
      await say(page, "grimalkin");
      await page.getByRole("heading", { name: "The door is open" }).waitFor();
      assert.deepEqual(await saved(page), ["familiar"]);
      await open(page, "/conungeon/pardon");
      await page.getByRole("heading", { name: "This pardon is sealed" }).waitFor();
      assert.equal(await page.locator("svg.broken").count(), 0);
      await open(page, "/blog?view=stars");
      await page.getByRole("link", { name: "Your star for The Familiar" }).waitFor();
    });

    await t.test("a screen reader can reach the true name after the last hint", async () => {
      const page = await visit("/conungeon/familiar");
      for (let hint = 0; hint < 4; hint += 1) {
        assert.doesNotMatch(await page.locator("body").ariaSnapshot(), trueName);
        await page.getByRole("button", { name: /hint/ }).click();
      }
      await page.getByText("Show the hidden note").focus();
      await page.keyboard.press("Enter");
      assert.match(await page.locator("details").ariaSnapshot(), trueName);
    });

    await t.test("a cell stops lying to visitors who have its star", async () => {
      const page = await visit("/conungeon", ["cups"]);
      assert.equal(await page.getByText("Choose two cards to turn.").count(), 1);
      assert.equal(await page.locator(".whisper").count(), 0);
      await open(page, "/conungeon/channels");
      assert.match(await page.locator(".whisper").textContent(), decoy);
    });
  });
}
