import { site } from "@/cms/config";
import { requireSession } from "@/cms/session";
import { store } from "@/cms/store";
import { LEAD_LABELS } from "@/cms/text";

function cell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

export async function GET() {
  if (!site.modules.leads.enabled) return new Response("Not found", { status: 404 });
  await requireSession();
  const leads = await store().listLeads();
  const lines = [
    ["Fecha", "Nombre", "Correo", "Teléfono", "Estado", "Mensaje"].join(","),
    ...leads.map((lead) =>
      [lead.createdAt, lead.name, lead.email, lead.phone, LEAD_LABELS[lead.status], lead.message].map(cell).join(","),
    ),
  ];
  return new Response(`\uFEFF${lines.join("\n")}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=mensajes.csv",
    },
  });
}
