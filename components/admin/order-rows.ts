import { formatDate, text, type Status } from "@/cms/text";
import type { Entry } from "@/cms/types";
import type { OrderRow } from "@/components/admin/order-list";

export function orderRow(entry: Entry, resourceKey: string, publicBase?: string): OrderRow {
  const extras = [entry.data.location, entry.data.city, entry.data.venue, entry.data.year]
    .filter((value): value is string | number => (typeof value === "string" && value.length > 0) || typeof value === "number")
    .map(String);
  const when = formatDate(entry.data.starts_at) || formatDate(entry.data.published_at);
  const stamp = entry.data.starts_at ?? entry.data.published_at ?? entry.data.year;
  return {
    id: entry.id,
    href: `/admin/${resourceKey}/${entry.id}`,
    title: text(entry.data.title) || entry.slug,
    status: entry.status as Status,
    meta: [when, ...extras].filter(Boolean).join(" · ") || undefined,
    stamp: typeof stamp === "string" || typeof stamp === "number" ? String(stamp) : undefined,
    publicHref: entry.status === "published" && publicBase ? `${publicBase}/${entry.slug}` : undefined,
  };
}
