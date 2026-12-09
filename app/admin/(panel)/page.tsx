import type { Metadata } from "next";
import Link from "next/link";
import { collectionModules, site } from "@/cms/config";
import { requireSession } from "@/cms/session";
import { sortEntries, store } from "@/cms/store";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await requireSession();
  const modules = collectionModules();
  const lists = await Promise.all(modules.map(async (module) => ({ module, entries: await store().listEntries(module.entryType) })));
  const leads = site.modules.leads.enabled ? await store().listLeads() : [];
  const fresh = leads.filter((lead) => lead.status === "new").length;

  return (
    <>
      <PageHeader
        title={`Hola, ${session.fullName.split(" ")[0] || "equipo"}`}
        description={
          session.mode === "local"
            ? "Estás en modo local. El contenido vive en este equipo hasta que conectes Supabase."
            : "Lo publicado en el panel es lo que ve el sitio."
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {lists.map(({ module, entries }) => {
          const published = sortEntries(module.entryType, entries).filter((entry) => entry.status === "published").length;
          return (
            <Link key={module.key} href={`/admin/${module.key}`} className="rounded-lg border border-zinc-200 bg-white p-4 hover:border-zinc-400">
              <p className="text-sm text-zinc-500">{module.label}</p>
              <p className="mt-2 text-2xl font-semibold text-zinc-900">{entries.length}</p>
              <p className="text-xs text-zinc-500">{published} publicados</p>
            </Link>
          );
        })}
        {site.modules.leads.enabled ? (
          <Link href="/admin/leads" className="rounded-lg border border-zinc-200 bg-white p-4 hover:border-zinc-400">
            <p className="text-sm text-zinc-500">Mensajes</p>
            <p className="mt-2 text-2xl font-semibold text-zinc-900">{leads.length}</p>
            <p className="text-xs text-zinc-500">{fresh} sin atender</p>
          </Link>
        ) : null}
      </div>
    </>
  );
}
