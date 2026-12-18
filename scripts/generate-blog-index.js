import fs from "fs";
import path from "path";
import { pathToFileURL } from "node:url";
import matter from "front-matter";
import MarkdownIt from "markdown-it";
import hljs from "highlight.js";

const POSTS_DIR = path.resolve("src/blog/posts");
const OUTPUT_DIR = path.resolve("src/blog/rendered");
const INDEX_FILE = path.resolve("src/blog/posts-index.json");
const RSS_FILE = path.resolve("public/rss.xml");
const SITE_URL = "https://archonsarcanaeum.xyz";
const BLOG_URL = `${SITE_URL}/#/blog`;
const FEED_URL = `${SITE_URL}/rss.xml`;

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight: function (str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        const highlighted = hljs.highlight(str, { language: lang, ignoreIllegals: true }).value;
        return `<pre><code class="hljs language-${lang}">${highlighted}</code></pre>`;
      } catch (err) {
        console.error(err);
      }
    }
    return "";
  },
});

// Keep the Markdown title in the source for standalone readers. Vue renders the page title.
export function renderArticle(body) {
  const env = {};
  const tokens = md.parse(body, env);
  const first = tokens.findIndex(
    (token) => token.type !== "html_block" || token.content.replace(/<!--[\s\S]*?-->/g, "").trim(),
  );
  if (tokens[first]?.type === "heading_open" && tokens[first].tag === "h1") tokens.splice(first, 3);
  const sections = [];
  tokens.forEach((token, index) => {
    if (token.type !== "heading_open" || token.tag !== "h2") return;
    const id = "section-" + (sections.length + 1);
    token.attrSet("id", id);
    token.attrSet("tabindex", "-1");
    // markdown-it skips code spans in renderInlineAsText. Keep the original tokens for the HTML.
    const label = tokens[index + 1].children.map((child) =>
      child.type === "code_inline" ? { ...child, type: "text" } : child,
    );
    const title = md.renderer.renderInlineAsText(label, md.options, env);
    sections.push({ id, title });
  });
  return { sections, content: md.renderer.render(tokens, md.options, env) };
}

for (const rule of ["fence", "code_block"]) {
  const render = md.renderer.rules[rule];
  md.renderer.rules[rule] = (...args) =>
    '<div class="example"><button type="button" class="copy-code" aria-live="polite">Copy code</button>' +
    render(...args) +
    "</div>";
}

function calculateReadingTime(content) {
  const wordsPerMinute = 200;
  const words = content.trim().split(/\s+/).length;
  return Math.ceil(words / wordsPerMinute);
}

function extractExcerpt(content, maxLength = 160) {
  const plainText = content.replace(/[#*`]/g, "").trim();
  return plainText.length > maxLength ? plainText.substring(0, maxLength) + "..." : plainText;
}

function escapeXml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatRssDate(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return new Date().toUTCString();
  }
  return date.toUTCString();
}

function generateRssFeed(postsMetadata) {
  const latestPostDate = postsMetadata[0]?.frontmatter.date;
  const lastBuildDate = formatRssDate(latestPostDate || new Date().toISOString());

  const items = postsMetadata
    .map((post) => {
      const postUrl = `${BLOG_URL}/${encodeURIComponent(post.slug)}`;
      const categories = (post.frontmatter.tags || [])
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");
      const author = post.frontmatter.author
        ? `      <author>${escapeXml(post.frontmatter.author)}</author>\n`
        : "";

      return `    <item>
      <title>${escapeXml(post.frontmatter.title)}</title>
      <link>${escapeXml(postUrl)}</link>
      <guid>${escapeXml(postUrl)}</guid>
      <pubDate>${formatRssDate(post.frontmatter.date)}</pubDate>
      <description>${escapeXml(post.frontmatter.excerpt || "")}</description>
${author}${categories ? `${categories}\n` : ""}    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Commits &amp; Conjurations</title>
    <link>${escapeXml(BLOG_URL)}</link>
    <description>Field notes from the homelab of jabez007</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(FEED_URL)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

function generateIndex() {
  if (!fs.existsSync(POSTS_DIR)) {
    console.error(`Error: Blog posts directory not found at ${POSTS_DIR}`);
    process.exit(1);
  }

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const files = fs.readdirSync(POSTS_DIR).filter((file) => file.endsWith(".md"));
  const postsMetadata = [];
  const tags = new Set();
  const authors = new Set();

  files.forEach((file) => {
    const filePath = path.join(POSTS_DIR, file);
    const content = fs.readFileSync(filePath, "utf-8");
    const { attributes, body } = matter(content);

    if (attributes.draft) {
      return;
    }

    const key = path.basename(file, ".md");
    const slug = attributes.slug || key.replace(/^\d{4}-\d{2}-\d{2}-/, "");
    const excerpt = attributes.excerpt || extractExcerpt(body);

    const date = attributes.date;
    let dateStr = "";
    if (date instanceof Date) {
      dateStr = date.toISOString().split("T")[0];
    } else if (date) {
      dateStr = String(date);
    }

    const metadata = {
      id: key,
      slug,
      frontmatter: {
        ...attributes,
        excerpt,
        date: dateStr,
      },
      readingTime: calculateReadingTime(body),
    };

    postsMetadata.push(metadata);

    const postData = {
      ...metadata,
      ...renderArticle(body),
    };

    fs.writeFileSync(path.join(OUTPUT_DIR, `${slug}.json`), JSON.stringify(postData, null, 2));

    if (attributes.tags) {
      attributes.tags.forEach((tag) => tags.add(tag));
    }
    if (attributes.author) {
      authors.add(attributes.author);
    }
  });

  postsMetadata.sort((a, b) => {
    const timeA = new Date(a.frontmatter.date).getTime() || 0;
    const timeB = new Date(b.frontmatter.date).getTime() || 0;
    return timeB - timeA;
  });

  const index = {
    posts: postsMetadata,
    tags: Array.from(tags).sort(),
    authors: Array.from(authors).sort(),
    totalPosts: postsMetadata.length,
  };

  fs.mkdirSync(path.dirname(INDEX_FILE), { recursive: true });
  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2));

  fs.mkdirSync(path.dirname(RSS_FILE), { recursive: true });
  fs.writeFileSync(RSS_FILE, generateRssFeed(postsMetadata));
  console.log(`Successfully generated blog index, RSS feed, and rendered ${postsMetadata.length} posts.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) generateIndex();
