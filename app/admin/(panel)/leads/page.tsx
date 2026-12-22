import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setLeadStatus } from "@/app/admin/content-actions";
import { DeleteLeadButton } from "@/components/admin/delete-lead-button";
import { Badge, ButtonLink, EmptyState, PageHeader, Select } from "@/components/admin/ui";
import { site } from "@/cms/config";
import { requireSession } from "@/cms/session";
import { store } from "@/cms/store";
import { LEAD_LABELS, canWrite, formatWhen, type LeadStatus } from "@/cms/text";

export const metadata: Metadata = { title: "Mensajes" };

const TONE: Record<LeadStatus, "blue" | "amber" | "neutral"> = {
  new: "blue",
  contacted: "amber",
  closed: "neutral",
};

export default async function LeadsPage() {
  if (!site.modules.leads.enabled) notFound();
  const session = await requireSession();
  const leads = await store().listLeads();
  const editable = canWrite(session.role);

  return (
    <>
      <PageHeader
        title="Mensajes"
        description="Llegan desde el formulario de contacto. Un editor puede cambiar el estado o eliminar un mensaje."
        actions={<ButtonLink href="/admin/leads/csv" variant="outline">Descargar CSV</ButtonLink>}
      />
      {!leads.length ? (
        <EmptyState>Todavía no hay mensajes.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {leads.map((lead) => (
            <li key={lead.id} className="rounded-lg border border-zinc-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-zinc-900">{lead.name}</p>
                  <p className="text-sm text-zinc-500">
                    <a className="underline-offset-2 hover:underline" href={`mailto:${lead.email}`}>{lead.email}</a>
                    {lead.phone ? ` · ${lead.phone}` : ""} · {formatWhen(lead.createdAt)}
                  </p>
                </div>
                <Badge tone={TONE[lead.status]}>{LEAD_LABELS[lead.status]}</Badge>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-800">{lead.message}</p>
              {editable ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <form action={setLeadStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={lead.id} />
                    <Select name="status" defaultValue={lead.status} aria-label={`Estado de ${lead.name}`} className="max-w-48">
                      {Object.entries(LEAD_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </Select>
                    <button type="submit" className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline">
                      Actualizar
                    </button>
                  </form>
                  <DeleteLeadButton id={lead.id} name={lead.name} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
