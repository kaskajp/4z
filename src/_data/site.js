const { createHash } = require("node:crypto");
const fs = require("node:fs/promises");
const markdown = require("markdown-it")({ html: true, linkify: true });
const sanitize = require("sanitize-html");

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

function requiredText(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Missing publication text");
  return value;
}

function externalLink(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid project link");
  return url.href;
}

function reader(env) {
  const { STOWPOT_URL: url, STOWPOT_READ_TOKEN: token, STOWPOT_PUBLICATION_ID: id } = env;
  if (!url && !token && !id && env.ELEVENTY_ENV !== "production") return;
  if (!url || !token || !uuid.test(id)) throw new Error("Incomplete Stowpot configuration");

  return async (itemId, format) => {
    if (!uuid.test(itemId)) throw new Error("Invalid Stowpot item ID");
    const result = await fetch(url.replace(/\/$/, "") + "/v1/items/" + itemId, {
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      signal: AbortSignal.timeout(8000)
    });
    if (!result.ok) throw new Error("Stowpot returned HTTP " + result.status);
    const { content } = await result.json();
    if (content.format !== format) throw new Error("Unexpected content format for " + itemId);
    return content.value;
  };
}

async function assetUrl(path) {
  const contents = await fs.readFile("src/assets/" + path);
  const version = createHash("sha256").update(contents).digest("hex").slice(0, 12);
  return "/assets/" + path + "?v=" + version;
}

async function project(data) {
  const { name, description, category, cover, tags, url, demo, github } = data;
  [name, description, category, ...tags].forEach(requiredText);
  if (!/^[a-z0-9-]+$/.test(cover)) throw new Error("Invalid cover for " + name);
  const coverUrl = await assetUrl("images/" + cover + ".webp");
  return {
    name, description, category, coverUrl, tags,
    url: externalLink(url),
    demo: demo && externalLink(demo),
    github: github && externalLink(github)
  };
}

async function article({ slug, title, description, id }, read) {
  if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(slug)) throw new Error("Invalid article slug");
  const source = read ? await read(id, "markdown") : await fs.readFile("content/" + slug + ".md", "utf8");
  const html = sanitize(markdown.render(requiredText(source)), {
    allowedTags: [...sanitize.defaults.allowedTags, "ruby", "rb", "rt", "rp", "rtc"],
    allowedAttributes: { a: ["href"], "*": ["lang"] }
  });
  return { slug, title: requiredText(title), description: requiredText(description), html };
}

module.exports = async function site() {
  const read = reader(process.env);
  const data = read ? await read(process.env.STOWPOT_PUBLICATION_ID, "json")
    : JSON.parse(await fs.readFile("content/site.json", "utf8"));
  const projects = await Promise.all(data.projects.map(project));
  if (!projects.length) throw new Error("Empty project list");
  return {
    stylesheet: await assetUrl("css/style.css"),
    homeScript: await assetUrl("home.js"),
    shareImage: "https://4z.nu" + await assetUrl("images/share.png"),
    intro: requiredText(data.intro),
    author: requiredText(data.author),
    description: requiredText(data.description),
    projects,
    categories: [...new Set(projects.map(item => item.category))].sort(),
    notes: await Promise.all(data.notes.map(note => article(note, read)))
  };
};
