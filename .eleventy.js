module.exports = function(config) {
  config.addPassthroughCopy("src/assets");
  config.addPassthroughCopy("src/robots.txt");
  config.addWatchTarget("content/");
  config.addFilter("jsonLd", value => JSON.stringify(value).replace(/</g, "\\u003c"));
  config.addFilter("schema", (site, note, url) => {
    const author = { "@type": "Person", name: site.author, url: "https://4z.nu/", sameAs: "https://github.com/kaskajp" };
    const page = {
      "@context": "https://schema.org",
      "@type": note ? "Article" : "CollectionPage",
      url: "https://4z.nu" + url,
      name: note?.title || "4z.nu",
      description: note?.description || site.description,
      image: "https://4z.nu/assets/images/share.png",
      author
    };
    if (note) return { ...page, headline: note.title };
    page.mainEntity = {
      "@type": "ItemList",
      itemListElement: site.projects.map(({ name, url }, index) => ({
        "@type": "ListItem", position: index + 1, name, url
      }))
    };
    return page;
  });
  return {
    dir: { input: "src", output: "_site", layouts: "_layouts" },
    templateFormats: ["njk"]
  };
};
