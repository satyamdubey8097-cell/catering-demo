/* HOMIES — shop links. Used by the pages and server.mjs, so they always agree.
   Every shop lives at  /<city>/<page>/   e.g. /mumbai/grand-hair-dressers/
   - city: the city name, lowercased with dashes ("Navi Mumbai" -> "navi-mumbai")
   - page: shop.page if set, otherwise the slug with the city removed from the end */
(function (g) {
  const slugify = (t) =>
    String(t || "")
      .normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const citySlug = (s) => slugify(s.city);
  const pageSlug = (s) => {
    if (s.page) return s.page;
    const c = citySlug(s);
    return c && s.slug.endsWith("-" + c) && s.slug.length > c.length + 1 ? s.slug.slice(0, -(c.length + 1)) : s.slug;
  };
  const shopPath = (s) => `${citySlug(s)}/${pageSlug(s)}/`;
  // top-level folders a city may never be named after
  const RESERVED = ["assets", "data", "s", "sales", "uploads", "api", "photos", "node_modules", "index", "shop"];
  g.HOMIES_PATHS = { slugify, citySlug, pageSlug, shopPath, RESERVED };
})(typeof window !== "undefined" ? window : globalThis);
