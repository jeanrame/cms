import type { Metadata } from "next";
import { text } from "@/cms/text";

function coverImage(data: Record<string, unknown> | undefined, fallbackAlt: string) {
  const cover = data?.cover;
  if (!cover || typeof cover !== "object") return undefined;
  const record = cover as Record<string, unknown>;
  if (typeof record.url !== "string" || !record.url) return undefined;
  const alt = typeof record.alt === "string" && record.alt.trim() ? record.alt.trim() : fallbackAlt;
  return { url: record.url, alt };
}

export function entryMetadata(data: Record<string, unknown> | undefined, fallback: string): Metadata {
  const seoTitle = text(data?.seo_title);
  const visible = text(data?.title) || fallback;
  const title = seoTitle || visible;
  const description = text(data?.seo_description) || text(data?.summary) || undefined;
  const image = coverImage(data, title);
  return {
    title: seoTitle ? { absolute: seoTitle } : visible,
    description,
    openGraph: {
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}
