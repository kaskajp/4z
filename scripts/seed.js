const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const publication = require("../content/site.json");

async function create(title, format, value) {
  const { STOWPOT_URL, STOWPOT_WRITE_TOKEN } = process.env;
  if (!STOWPOT_URL || !STOWPOT_WRITE_TOKEN) throw new Error("Set STOWPOT_URL and STOWPOT_WRITE_TOKEN");
  const body = JSON.stringify({ title, content: { format, value } });
  const result = await fetch(STOWPOT_URL.replace(/\/$/, "") + "/v1/items", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + STOWPOT_WRITE_TOKEN,
      "Content-Type": "application/json",
      "Idempotency-Key": "4z-" + createHash("sha256").update(body).digest("hex")
    },
    body,
    redirect: "error",
    signal: AbortSignal.timeout(10000)
  });
  if (!result.ok) throw new Error(title + " returned HTTP " + result.status);
  return (await result.json()).id;
}

async function seed() {
  for (const note of publication.notes) {
    const markdown = readFileSync("content/" + note.slug + ".md", "utf8");
    note.id = await create(note.title, "markdown", markdown);
  }
  console.log(await create("4z.nu", "json", publication));
}

seed();
