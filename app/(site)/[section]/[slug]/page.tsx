import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { moduleBySection } from "@/cms/config";
import { coverOf, getPublished, readSections } from "@/cms/content";
import { sectionIsOn } from "@/cms/sections";
import { entryMetadata } from "@/cms/seo";
import { formatDate, text } from "@/cms/text";
import { EntryBody } from "@/components/site/entry-card";

type Params = { section: string; slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section, slug } = await params;
  const module = moduleBySection(section);
  const entry = module ? await getPublished(module.entryType, slug) : null;
  return entryMetadata(entry?.data, module?.label || "Página");
}

export default async function EntryPage({ params }: { params: Promise<Params> }) {
  const { section, slug } = await params;
  const module = moduleBySection(section);
  if (!module) notFound();
  if (!sectionIsOn(await readSections(), module.key)) notFound();
  const entry = await getPublished(module.entryType, slug);
  if (!entry) notFound();
  const cover = coverOf(entry);
  const when = formatDate(entry.data.starts_at) || formatDate(entry.data.ends_at) || formatDate(entry.data.published_at);
  const facts = [entry.data.location, entry.data.city, entry.data.venue, entry.data.year]
    .filter((value): value is string | number => typeof value === "string" || typeof value === "number")
    .map(String);

  return (
    <main className="mx-auto max-w-3xl px-5 py-14">
      <Link href={module.path} className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{module.label}</Link>
      <h1 className="site-serif mt-3 text-5xl leading-tight">{text(entry.data.title)}</h1>
      {text(entry.data.summary) ? <p className="mt-4 text-lg text-[var(--muted)]">{text(entry.data.summary)}</p> : null}
      {when || facts.length ? (
        <p className="mt-4 text-sm text-[var(--muted)]">{[when, ...facts].filter(Boolean).join(" · ")}</p>
      ) : null}
      {cover ? <img src={cover.url} alt={cover.alt || text(entry.data.title)} className="mt-8 aspect-[16/10] w-full object-cover" /> : null}
      {text(entry.data.body) ? <div className="mt-8"><EntryBody value={text(entry.data.body)} /></div> : null}
    </main>
  );
}
