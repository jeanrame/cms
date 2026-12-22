import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/admin/auth-actions";
import { AdminNav, type NavSection } from "@/components/admin/nav";
import { AdminToast } from "@/components/admin/toast";
import { Button } from "@/components/admin/ui";
import { site } from "@/cms/config";
import { resources } from "@/cms/resources";
import { requireSession } from "@/cms/session";
import { ROLE_LABELS } from "@/cms/text";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  const items = resources();
  const sections: NavSection[] = [
    { items: [{ href: "/admin", label: "Dashboard", exact: true }] },
    {
      title: "Contenido",
      items: items.filter((item) => item.group === "content").map((item) => ({ href: `/admin/${item.key}`, label: item.title })),
    },
    {
      title: "Ajustes",
      items: items.filter((item) => item.group === "settings").map((item) => ({ href: `/admin/${item.key}`, label: item.title })),
    },
  ];
  if (site.modules.leads.enabled) sections.push({ title: "Contactos", items: [{ href: "/admin/leads", label: "Mensajes" }] });
  sections.push({ title: "Biblioteca", items: [{ href: "/admin/medios", label: "Medios" }] });
  if (session.role === "admin") sections.push({ title: "Equipo", items: [{ href: "/admin/usuarios", label: "Usuarios" }] });

  return (
    <div className="flex h-dvh overflow-hidden bg-zinc-50 text-zinc-900">
      <aside className="flex h-full w-60 shrink-0 flex-col border-r border-zinc-200 bg-white">
        <div className="shrink-0 border-b border-zinc-100 px-5 py-4">
          <Link href="/admin" className="flex items-baseline gap-2">
            <span className="truncate text-sm font-semibold text-zinc-900">{site.name}</span>
            <span className="text-lg font-semibold tracking-wide">CMS</span>
          </Link>
          {session.mode === "local" ? <p className="mt-1 text-[11px] uppercase tracking-wide text-amber-700">Modo local</p> : null}
        </div>
        <AdminNav sections={sections} />
        <div className="shrink-0 border-t border-zinc-100 px-4 py-3">
          <p className="truncate text-xs font-medium text-zinc-800">{session.fullName}</p>
          <p className="truncate text-xs text-zinc-500">{ROLE_LABELS[session.role]}</p>
          <form action={signOut} className="mt-2">
            <Button type="submit" variant="ghost" size="sm" className="-ml-3">
              Cerrar sesión
            </Button>
          </form>
        </div>
      </aside>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-5 py-6 md:px-8 md:py-8">
        <Suspense fallback={null}>
          <AdminToast />
        </Suspense>
        {children}
      </main>
    </div>
  );
}
