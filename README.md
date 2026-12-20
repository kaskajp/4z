# 4z.nu

Eleventy renders the project gallery, notes and sitemap from Stowpot. Nginx serves the generated files. Visitors never contact the CMS. The checked-in `docs/` directory is the previous GitHub Pages site and stays separate from the new output in `_site/`.

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm test
npm run serve
```

With no CMS settings, development reads the example publication in `content/site.json` and the accompanying Markdown files. Run `npm run build` for a static build. To test real content, set the three runtime variables below before starting Eleventy.

## Stowpot

Use a dedicated [Stowpot](https://github.com/kaskajp/stowpot) instance for the public site. To initialize a new instance, set `STOWPOT_URL` and a temporary `STOWPOT_WRITE_TOKEN`, then run `npm run seed`. Save the printed publication ID. The script creates the notes first, then a JSON item referencing those notes. Identical inputs use the same idempotency keys. Seeding after changing the example content can create new items.

For an existing site, edit the publication in Stowpot. The project array determines display order. Each project has a name, description, HTTPS URL, category, tags and cover. The cover is the filename without the extension of a WebP in `src/assets/images/`. Add new artwork to the repository before referencing it. A ratio near 2.2 to 1 works well. Each note has a title, description, URL slug and Markdown item ID. Keep the existing slugs to preserve links.

Set these variables at runtime only.

| Variable | Value |
| --- | --- |
| `STOWPOT_URL` | Internal CMS origin reachable from the site container |
| `STOWPOT_READ_TOKEN` | Dedicated read-only credential |
| `STOWPOT_PUBLICATION_ID` | UUID of the site's JSON publication |

Run `npm run build:prod` to validate the publication. Missing configuration, unavailable content and unknown cover names fail the production build. Keep all write credentials outside the site environment.

## Coolify

Build the root Dockerfile on pushes to `main`. Set the internal port to `8080`, health check to `GET /`, and the three runtime variables above. The container generates the site at startup. Redeploy after editing Stowpot content to publish the new revision. For a local container test, put only the read settings in a private environment file and attach the container to a network that can reach Stowpot.

```sh
docker build -t fourz .
docker run --rm --env-file .env --network "$CMS_NETWORK" -p 127.0.0.1:4242:8080 fourz
```

Use a signed GitHub push webhook to Coolify. Keep automatic deployment disabled until launch approval. At launch, configure the apex and www domains with the apex as canonical, enable deployment on push and verify the first deployment before switching DNS. Check HTTPS, the www redirect, the existing guide URLs, `/robots.txt`, `/sitemap.xml` and `/assets/images/share.png`. Repeat Lighthouse against the public URL. Preview hostnames receive a noindex header.
