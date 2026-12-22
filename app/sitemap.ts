import type { MetadataRoute } from "next";
import { collectionModules, site } from "@/cms/config";
import { listPublished, readSections } from "@/cms/content";
import { sectionIsOn } from "@/cms/sections";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const sections = await readSections();
  const entries = await Promise.all(
    collectionModules()
      .filter((module) => sectionIsOn(sections, module.key))
      .map(async (module) => {
        const published = await listPublished(module.entryType);
        return [
          { url: `${base}${module.path}` },
          ...published.map((entry) => ({ url: `${base}${module.path}/${entry.slug}`, lastModified: entry.updatedAt })),
        ];
      }),
  );
  return [
    { url: base },
    ...(site.modules.leads.enabled && sectionIsOn(sections, "leads") ? [{ url: `${base}${site.modules.leads.path}` }] : []),
    ...entries.flat(),
  ];
}
