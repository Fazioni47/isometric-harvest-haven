import { describe, expect, it } from "vitest";
import { getRouter } from "@/router";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

describe("public sitemap", () => {
  it("includes the game home page and excludes the sitemap endpoint", () => {
    expect(sitemapStaticPaths(getRouter())).toEqual(["/"]);
  });

  it("uses the public domain without inventing a modification date", () => {
    const xml = sitemapXML("https://sitiopedevento.online", [{ path: "/" }]);
    expect(xml).toContain("<loc>https://sitiopedevento.online/</loc>");
    expect(xml).not.toContain("<lastmod>");
  });
});
