import type { MetadataRoute } from "next";
import { collectionModules, site } from "@/cms/config";
import { listPublished } from "@/cms/content";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const entries = await Promise.all(
    collectionModules().map(async (module) => {
      const published = await listPublished(module.entryType);
      return [
        { url: `${base}${module.path}` },
        ...published.map((entry) => ({ url: `${base}${module.path}/${entry.slug}`, lastModified: entry.updatedAt })),
      ];
    }),
  );
  return [
    { url: base },
    ...(site.modules.leads.enabled ? [{ url: `${base}${site.modules.leads.path}` }] : []),
    ...entries.flat(),
  ];
}
