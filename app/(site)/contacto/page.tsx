import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactForm } from "@/app/(site)/contacto/contact-form";
import { site } from "@/cms/config";
import { readSections, readSettings } from "@/cms/content";
import { sectionIsOn } from "@/cms/sections";
import { text } from "@/cms/text";

export const metadata: Metadata = { title: site.modules.leads.label };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ enviado?: string }> }) {
  if (!site.modules.leads.enabled) notFound();
  if (!sectionIsOn(await readSections(), "leads")) notFound();
  const [query, settings] = await Promise.all([searchParams, readSettings()]);
  return (
    <main className="mx-auto grid max-w-5xl gap-12 px-5 py-14 md:grid-cols-[0.8fr_1.2fr]">
      <div>
        <h1 className="site-serif text-5xl">{site.modules.leads.label}</h1>
        {text(settings.tagline) ? <p className="mt-4 text-[var(--muted)]">{text(settings.tagline)}</p> : null}
        <div className="mt-6 space-y-1 text-sm">
          {typeof settings.email === "string" && settings.email ? <p>{settings.email}</p> : null}
          {typeof settings.phone === "string" && settings.phone ? <p>{settings.phone}</p> : null}
          {typeof settings.address === "string" && settings.address ? <p>{settings.address}</p> : null}
        </div>
      </div>
      {query.enviado ? (
        <p className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-6 text-sm">Gracias. Recibimos tu mensaje.</p>
      ) : (
        <ContactForm />
      )}
    </main>
  );
}
