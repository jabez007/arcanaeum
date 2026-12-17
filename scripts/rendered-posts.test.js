// Run after npm run generate-index with node --test.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderArticle } from "./generate-blog-index.js";

const read = (path) => JSON.parse(readFileSync("src/blog/" + path, "utf8"));
const { posts } = read("posts-index.json");

test("the published archive has field notes", () => assert.ok(posts.length));

test("the reader supplies the title even after leading editorial comments", () => {
  const comments = "<!-- First -->\n<!-- Second\nline -->\n";
  const { content } = renderArticle(comments + "\n# Title\n\nBody");
  assert.equal(content, comments + "<p>Body</p>\n");
  assert.match(renderArticle("Introduction\n\n# Later").content, /<h1>Later<\/h1>/);
});

test("section labels include inline code as plain text without changing the heading", () => {
  const { sections, content } = renderArticle("## Install `systemctl`\n\n## `<command>`");
  assert.deepEqual(
    sections.map((section) => section.title),
    ["Install systemctl", "<command>"],
  );
  assert.match(content, /<code>&lt;command&gt;<\/code>/);
});

function assertCopyableExamples(content) {
  const buttons = (content.match(/class="copy-code"/g) ?? []).length;
  assert.equal(buttons, (content.match(/<pre\b/g) ?? []).length);
  // BlogPost copies from the button's next element sibling.
  const pair = /<button\b[^>]*class="copy-code"[^>]*>[^<]*<\/button>\s*<pre\b[^>]*>\s*<code\b/g;
  assert.equal((content.match(pair) ?? []).length, buttons);
}

test("the copy button must immediately precede its code block", () => {
  const button = '<button class="copy-code">Copy code</button>';
  const block = "<pre><code>test</code></pre>";
  assertCopyableExamples(button + block);
  assert.throws(() => assertCopyableExamples(block + button), assert.AssertionError);
  assert.throws(() => assertCopyableExamples(button + "<pre>test</pre>"), assert.AssertionError);
});

for (const post of posts) {
  test(post.slug + " has a single page title, reachable sections and copyable examples", () => {
    const { content, sections } = read("rendered/" + post.slug + ".json");
    // The reader supplies the page title from front matter.
    assert.ok(post.frontmatter.title);
    assert.doesNotMatch(content, /<h1\b/);
    assert.equal(sections.length, (content.match(/<h2\b/g) ?? []).length);
    assert.equal(new Set(sections.map((s) => s.id)).size, sections.length);
    for (const { id, title } of sections) {
      assert.ok(title.trim());
      assert.ok(content.includes('id="' + id + '"'));
    }
    assertCopyableExamples(content);
  });
}
