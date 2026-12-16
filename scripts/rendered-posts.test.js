// Run after npm run generate-index with node --test.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync("src/blog/" + path, "utf8"));
const { posts } = read("posts-index.json");

test("the published archive has field notes", () => assert.ok(posts.length));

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
    assert.equal(
      (content.match(/class="copy-code"/g) ?? []).length,
      (content.match(/<pre\b/g) ?? []).length,
    );
  });
}
