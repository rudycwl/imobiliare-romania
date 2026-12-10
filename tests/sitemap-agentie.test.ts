import { test } from "node:test";
import assert from "node:assert/strict";
import { linkuriDinSitemap, linkuriNoi } from "@/lib/sitemap-agentie";

test("sitemap: paginile sau sitemap-urile copil", () => {
  assert.deepEqual(linkuriDinSitemap(`<urlset><url><loc>https://a.ro/x-de-vanzare-cluj-napoca-1</loc></url><url><loc> https://a.ro/?a=1&amp;b=2 </loc></url></urlset>`).pagini, [
    "https://a.ro/x-de-vanzare-cluj-napoca-1",
    "https://a.ro/?a=1&b=2",
  ]);
  const idx = linkuriDinSitemap(`<sitemapindex><sitemap><loc>https://a.ro/s1.xml</loc></sitemap></sitemapindex>`);
  assert.deepEqual(idx, { pagini: [], copii: ["https://a.ro/s1.xml"] });
});

test("linkuri noi: doar anunțuri de pe site-ul agenției, fără cele pe care le avem (indiferent de www sau / la final)", () => {
  const pagini = [
    "https://grandimobexpert.ro/apartament-2-camere-de-vanzare-floresti-8043",
    "https://grandimobexpert.ro/apartament-1-camera-de-inchiriat-gheorgheni-cluj-napoca-7902",
    "https://grandimobexpert.ro/apartament-1-camera-de-inchiriat-gheorgheni-cluj-napoca-7902/",
    "https://grandimobexpert.ro/contact",
    "https://alt-site.ro/apartament-2-camere-de-vanzare-floresti-9999",
  ];
  const avem = new Set(["https://www.grandimobexpert.ro/apartament-2-camere-de-vanzare-floresti-8043/"]);
  assert.deepEqual(linkuriNoi(pagini, "https://grandimobexpert.ro", avem), ["https://grandimobexpert.ro/apartament-1-camera-de-inchiriat-gheorgheni-cluj-napoca-7902"]);
});
