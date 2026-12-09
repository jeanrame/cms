import Link from "next/link";
import { coverOf } from "@/cms/content";
import { formatDate, text } from "@/cms/text";
import type { Entry } from "@/cms/types";

export function EntryCard({ entry, href }: { entry: Entry; href: string }) {
  const cover = coverOf(entry);
  const when = formatDate(entry.data.starts_at) || formatDate(entry.data.published_at);
  const place = [entry.data.location, entry.data.city].find((value) => typeof value === "string" && value);
  return (
    <Link href={href} className="group block">
      <div className="aspect-[4/3] overflow-hidden bg-[var(--line)]">
        {cover ? <img src={cover.url} alt={cover.alt || text(entry.data.title)} className="h-full w-full object-cover" /> : null}
      </div>
      <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
        {when || (typeof place === "string" ? place : "\u00a0")}
      </p>
      <h2 className="site-serif mt-1 text-2xl group-hover:underline">{text(entry.data.title)}</h2>
      {text(entry.data.summary) ? <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{text(entry.data.summary)}</p> : null}
    </Link>
  );
}

export function EntryBody({ value }: { value: string }) {
  const parts = value.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  return (
    <div className="space-y-4 text-base leading-relaxed">
      {parts.map((part, index) => (
        <p key={index} className="whitespace-pre-wrap">{part}</p>
      ))}
    </div>
  );
}
