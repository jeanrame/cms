import type { Metadata } from "next";
import Link from "next/link";
import { collectionModules, site } from "@/cms/config";
import { listPublished, publicSiteName, readPage, readSections } from "@/cms/content";
import { homePreviewCount } from "@/cms/home";
import { sectionIsOn } from "@/cms/sections";
import { mediaValue, text } from "@/cms/text";
import { EntryCard } from "@/components/site/entry-card";

export async function generateMetadata(): Promise<Metadata> {
  const [home, seo, name] = await Promise.all([readPage("home"), readPage("seo"), publicSiteName()]);
  const pageTitle = text(home?.data.seo_title);
  const siteTitle = text(seo?.data.title) || name;
  const description = text(home?.data.seo_description) || text(seo?.data.description) || text(home?.data.subtitle) || undefined;
  return {
    title: { absolute: pageTitle || siteTitle },
    description,
  };
}

export default async function HomePage() {
  const [home, name, sections] = await Promise.all([readPage("home"), publicSiteName(), readSections()]);
  const data = home?.data ?? {};
  const cover = mediaValue(data.cover);
  const video = mediaValue(data.hero_video);
  const projectsOn = site.modules.projects.enabled && sectionIsOn(sections, "projects");
  const postsOn = site.modules.posts.enabled && sectionIsOn(sections, "posts");
  const eventsOn = site.modules.events.enabled && sectionIsOn(sections, "events");
  const projects = projectsOn ? await listPublished(site.modules.projects.entryType) : [];
  const shown = projects.slice(0, homePreviewCount(site.modules.projects.entryType));
  const posts = postsOn
    ? (await listPublished(site.modules.posts.entryType)).slice(0, homePreviewCount(site.modules.posts.entryType))
    : [];
  const nextEvent = eventsOn ? (await listPublished(site.modules.events.entryType))[0] ?? null : null;

  return (
    <main>
      <section className="mx-auto grid max-w-5xl gap-8 px-5 py-16 md:grid-cols-[1.1fr_0.9fr] md:items-end">
        <div>
          {text(data.eyebrow) ? <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">{text(data.eyebrow)}</p> : null}
          <h1 className="site-serif mt-3 text-5xl leading-tight md:text-6xl">{text(data.title) || name}</h1>
          {text(data.subtitle) ? <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]">{text(data.subtitle)}</p> : null}
        </div>
        {video ? (
          <video src={video.url} muted playsInline controls className="aspect-[4/5] w-full bg-black object-cover" />
        ) : cover ? (
          <img src={cover.url} alt={cover.alt || name} className="aspect-[4/5] w-full object-cover" />
        ) : (
          <div className="hidden aspect-[4/5] bg-[var(--line)] md:block" />
        )}
      </section>

      {shown.length ? (
        <section className="mx-auto max-w-5xl px-5 py-8">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="site-serif text-3xl">{site.modules.projects.label}</h2>
            <Link href={site.modules.projects.path} className="text-sm text-[var(--muted)] underline-offset-2 hover:underline">Ver todos</Link>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {shown.map((entry) => (
              <EntryCard key={entry.id} entry={entry} href={`${site.modules.projects.path}/${entry.slug}`} />
            ))}
          </div>
        </section>
      ) : null}

      {posts.length || nextEvent ? (
        <section className="mx-auto grid max-w-5xl gap-10 px-5 py-12 md:grid-cols-2">
          {posts.length ? (
            <div>
              <h2 className="site-serif mb-4 text-3xl">{site.modules.posts.label}</h2>
              <div className="space-y-6">
                {posts.map((entry) => (
                  <EntryCard key={entry.id} entry={entry} href={`${site.modules.posts.path}/${entry.slug}`} />
                ))}
              </div>
            </div>
          ) : null}
          {nextEvent ? (
            <div>
              <h2 className="site-serif mb-4 text-3xl">{site.modules.events.label}</h2>
              <EntryCard entry={nextEvent} href={`${site.modules.events.path}/${nextEvent.slug}`} />
            </div>
          ) : null}
        </section>
      ) : null}

      {!shown.length && !posts.length && !nextEvent ? (
        <section className="mx-auto max-w-5xl px-5 pb-16 text-sm text-[var(--muted)]">
          {collectionModules().length
            ? "Publica el primer registro desde el panel para que aparezca aquí."
            : "Activa un módulo en cms/config.ts para listar contenido en la portada."}
        </section>
      ) : null}
    </main>
  );
}
