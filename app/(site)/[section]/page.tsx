import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { moduleBySection } from "@/cms/config";
import { listPublished, readSections } from "@/cms/content";
import { sectionIsOn } from "@/cms/sections";
import { EntryCard } from "@/components/site/entry-card";

type Params = { section: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section } = await params;
  const module = moduleBySection(section);
  return { title: module?.label ?? "Página" };
}

export default async function SectionPage({ params }: { params: Promise<Params> }) {
  const { section } = await params;
  const module = moduleBySection(section);
  if (!module) notFound();
  if (!sectionIsOn(await readSections(), module.key)) notFound();
  const entries = await listPublished(module.entryType);

  return (
    <main className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="site-serif text-5xl">{module.label}</h1>
      {entries.length ? (
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          {entries.map((entry) => (
            <EntryCard key={entry.id} entry={entry} href={`${module.path}/${entry.slug}`} />
          ))}
        </div>
      ) : (
        <p className="mt-8 text-sm text-[var(--muted)]">Todavía no hay {module.label.toLowerCase()} publicados.</p>
      )}
    </main>
  );
}
