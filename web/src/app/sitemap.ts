import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/catalog";
import { lhref } from "@/lib/i18n";

// Карта сайту з парами мов (uk — без префікса, en — /en). Поки стенд закритий (robots.txt Disallow,
// X-Robots-Tag noindex), карта ні на що не впливає — готова до запуску на бойовому домені (SITE_URL).
const SITE = (process.env.SITE_URL || "https://tabun.mycomputer.education").replace(/\/$/, "");
const PAGES = ["/", "/catalog", "/custom", "/gift", "/delivery", "/returns", "/sizes", "/care", "/faq", "/about", "/contacts", "/track", "/legal/offer", "/legal/privacy", "/legal/cookies"];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...PAGES, ...PRODUCTS.map((p) => `/product/${p.slug}`)];
  return paths.map((p) => {
    const uk = SITE + (p === "/" ? "" : p), en = SITE + lhref("en", p);
    return {
      url: uk,
      changeFrequency: p.startsWith("/product") || p === "/catalog" ? "weekly" : "monthly",
      priority: p === "/" ? 1 : p === "/catalog" ? 0.9 : p.startsWith("/product") ? 0.8 : 0.5,
      alternates: { languages: { uk, en, "x-default": uk } },
    };
  });
}
