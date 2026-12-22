const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { test } = require("node:test");
const site = require("../src/_data/site");

const publicationId = "00000000-0000-4000-8000-000000000001";
const noteId = "00000000-0000-4000-8000-000000000002";

function cms(t, { url = "https://example.org/", github, slug = "notes/example", status = 200 } = {}) {
  const env = {
    ...process.env,
    ELEVENTY_ENV: "production",
    STOWPOT_URL: "https://cms.example.org/",
    STOWPOT_READ_TOKEN: "test-read-token",
    STOWPOT_PUBLICATION_ID: publicationId
  };
  t.mock.property(process, "env", env);
  const manifest = {
    ...require("../content/site.json"),
    projects: [{ name: "Published", url, github, cover: "stowpot", category: "Tools", tags: [], description: "CMS item" }],
    notes: [{ id: noteId, title: "Test", description: "Japanese", slug }]
  };
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(options.headers.Authorization, "Bearer test-read-token");
    if (path === env.STOWPOT_URL + "v1/items/" + publicationId) {
      return Response.json({ content: { format: "json", value: manifest } }, { status });
    }
    assert.equal(path, env.STOWPOT_URL + "v1/items/" + noteId);
    const value = '<ruby>字<rt>じ</rt></ruby><script>alert(1)</script><a href="javascript:alert(1)">bad</a>';
    return Response.json({ content: { format: "markdown", value } });
  });
}

test("renders the selected publication and preserves ruby text without executable markup", async t => {
  cms(t);
  const published = await site();
  assert.equal(published.projects[0].name, "Published");
  assert.match(published.notes[0].html, /<ruby>字<rt>じ<\/rt><\/ruby>/);
  assert.doesNotMatch(published.notes[0].html, /script|alert/);
});

test("the homepage requests fresh assets when their content changes", async t => {
  const { default: Eleventy } = await import("@11ty/eleventy");
  t.mock.property(process, "env", { ELEVENTY_ENV: "development" });
  async function homepage() {
    const pages = await new Eleventy().toJSON();
    return pages.find(page => page.url === "/").content;
  }
  const original = await homepage();
  const readFile = fs.readFile;
  t.mock.method(fs, "readFile", (path, ...args) => {
    if (["src/assets/home.js", "src/assets/css/style.css", "src/assets/images/share.png"].includes(path)) {
      return Buffer.from("updated");
    }
    return readFile(path, ...args);
  });
  const updated = await homepage();
  const ogImage = /property="og:image" content="([^"]+)"/;
  for (const asset of [
    /src="([^"]*home\.js[^"]*)"/,
    /href="([^"]*style\.css[^"]*)"/,
    ogImage
  ]) {
    assert.notEqual(updated.match(asset)[1], original.match(asset)[1]);
  }
  const image = updated.match(ogImage)[1];
  assert.equal(updated.match(/name="twitter:image" content="([^"]+)"/)[1], image);
  assert.equal(JSON.parse(updated.match(/application\/ld\+json">([^<]+)</)[1]).image, image);
});

test("production fails instead of publishing fixtures when configuration is absent", async t => {
  t.mock.property(process, "env", { ELEVENTY_ENV: "production" });
  await assert.rejects(site, /Incomplete Stowpot configuration/);
});

test("a CMS outage fails the build", async t => {
  cms(t, { status: 503 });
  await assert.rejects(site, /HTTP 503/);
});

test("a project cannot execute code through its link", async t => {
  cms(t, { url: "javascript:alert(1)" });
  await assert.rejects(site, /Invalid project link/);
});

test("a repository link cannot execute code on the gallery", async t => {
  cms(t, { github: "javascript:alert(1)" });
  await assert.rejects(site, /Invalid project link/);
});

test("a note cannot write outside the output directory", async t => {
  cms(t, { slug: "../bad" });
  await assert.rejects(site, /Invalid article slug/);
});
