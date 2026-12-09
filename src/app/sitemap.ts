import type { MetadataRoute } from "next";
import { guides } from "@/lib/seo/guides";
import { englishGuides, englishGuideByFrenchSlug } from "@/lib/seo/english-guides";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.devisveto.fr";
const contentUpdatedAt = new Date("2026-07-31T12:00:00Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const coreRoutes: MetadataRoute.Sitemap = [
    {
      url: `${appUrl}/`,
      lastModified: contentUpdatedAt,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${appUrl}/analyser`,
      lastModified: contentUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${appUrl}/guides`,
      lastModified: contentUpdatedAt,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${appUrl}/ce-que-fait-devisveto`,
      lastModified: contentUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.65,
    },
    {
      url: `${appUrl}/confidentialite`,
      lastModified: contentUpdatedAt,
      changeFrequency: "yearly",
      priority: 0.35,
    },
  ];

  const guideRoutes: MetadataRoute.Sitemap = guides.map((guide) => ({
    url: `${appUrl}/guides/${guide.slug}`,
    lastModified: new Date(`${guide.updatedAt}T12:00:00Z`),
    changeFrequency: "monthly",
    priority: guide.slug === "comprendre-devis-veterinaire" ? 0.85 : 0.75,
  }));

  const pairs = [["/","/en"],["/analyser","/en/analyze"],["/guides","/en/guides"],["/ce-que-fait-devisveto","/en/about"],["/confidentialite","/en/privacy"]];
  const englishCore: MetadataRoute.Sitemap = pairs.map(([fr,en])=>({url:appUrl+en,lastModified:new Date("2026-12-09T12:00:00Z"),alternates:{languages:{fr:appUrl+fr,en:appUrl+en}}}));
  const localizedFrench = coreRoutes.map(route=>{
    const pair = pairs.find(([fr])=>route.url===appUrl+fr);
    return pair ? {...route,alternates:{languages:{fr:appUrl+pair[0],en:appUrl+pair[1]}}} : route;
  });
  const localizedGuides = guideRoutes.map((route,i)=>{
    const g=englishGuideByFrenchSlug.get(guides[i].slug);
    return g ? {...route,alternates:{languages:{fr:route.url,en:appUrl+"/en/guides/"+g.slug}}} : route;
  });
  const englishRoutes: MetadataRoute.Sitemap = englishGuides.map(g=>({url:appUrl+"/en/guides/"+g.slug,lastModified:new Date("2026-12-09T12:00:00Z"),alternates:{languages:{fr:appUrl+"/guides/"+g.frSlug,en:appUrl+"/en/guides/"+g.slug}}}));
  return [...localizedFrench,...localizedGuides,...englishCore,...englishRoutes];
}
