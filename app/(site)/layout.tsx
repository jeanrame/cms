import type { Metadata } from "next";
import type { ReactNode } from "react";
import { site } from "@/cms/config";
import { publicSiteName, readPage, readSettings } from "@/cms/content";
import { mediaValue, text } from "@/cms/text";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, settings, name] = await Promise.all([readPage("seo"), readSettings(), publicSiteName()]);
  const title = text(seo?.data.title) || name;
  const description = text(seo?.data.description) || text(settings.tagline) || site.description;
  const cover = mediaValue(seo?.data.cover);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  let metadataBase: URL | undefined;
  if (siteUrl) {
    try {
      metadataBase = new URL(siteUrl);
    } catch {
      metadataBase = undefined;
    }
  }
  return {
    metadataBase,
    title: { default: title, template: `%s · ${name}` },
    description,
    openGraph: {
      title,
      description,
      images: cover ? [{ url: cover.url, alt: cover.alt || title }] : undefined,
    },
  };
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
