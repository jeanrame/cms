import Link from "next/link";
import { collectionModules, site } from "@/cms/config";
import { publicSiteName, readSections, readSettings } from "@/cms/content";
import { sectionIsOn } from "@/cms/sections";
import { text } from "@/cms/text";

export async function SiteHeader() {
  const [name, sections] = await Promise.all([publicSiteName(), readSections()]);
  const links = [
    ...collectionModules()
      .filter((module) => sectionIsOn(sections, module.key))
      .map((module) => ({ href: module.path, label: module.label })),
    ...(site.modules.leads.enabled && sectionIsOn(sections, "leads")
      ? [{ href: site.modules.leads.path, label: site.modules.leads.label }]
      : []),
  ];
  return (
    <header className="border-b border-[var(--line)]">
      <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-4 px-5 py-5">
        <Link href="/" className="site-serif text-xl tracking-tight">{name}</Link>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-[var(--muted)] hover:text-[var(--foreground)]">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const settings = await readSettings();
  const name = await publicSiteName();
  const email = typeof settings.email === "string" ? settings.email : "";
  const phone = typeof settings.phone === "string" ? settings.phone : "";
  return (
    <footer className="mt-20 border-t border-[var(--line)]">
      <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-4 px-5 py-8 text-sm text-[var(--muted)]">
        <div>
          <p className="site-serif text-base text-[var(--foreground)]">{name}</p>
          <p className="mt-1 max-w-md">{text(settings.tagline)}</p>
          <p className="mt-2">
            {email ? <a href={`mailto:${email}`}>{email}</a> : null}
            {email && phone ? " · " : null}
            {phone}
          </p>
        </div>
        <Link href="/admin" className="underline-offset-2 hover:underline">Edición</Link>
      </div>
    </footer>
  );
}
