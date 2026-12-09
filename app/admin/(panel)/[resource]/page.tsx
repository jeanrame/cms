import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorForm } from "@/components/admin/editor-form";
import { DataTable } from "@/components/admin/data-table";
import { ButtonLink, Notice, PageHeader } from "@/components/admin/ui";
import { getResource } from "@/cms/resources";
import { requireSession } from "@/cms/session";
import { sortEntries, store } from "@/cms/store";
import { ROLE_RANK, STATUS_LABELS, formatWhen, text } from "@/cms/text";
import type { Entry } from "@/cms/types";
import type { Column } from "@/cms/resources";

type Params = { resource: string };
type Query = { guardado?: string; error?: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { resource: key } = await params;
  return { title: getResource(key)?.title ?? "CMS" };
}

function cells(entry: Entry, columns: Column[]) {
  return columns.map((column) => {
    if (column.key === "title") return text(entry.data.title) || entry.slug;
    if (column.key === "status") return STATUS_LABELS[entry.status];
    if (column.key === "sort") return String(entry.sort);
    const value = entry.data[column.key];
    if (column.key.endsWith("_at")) return formatWhen(value);
    if (typeof value === "number") return String(value);
    if (typeof value === "string") return value || "—";
    return text(value) || "—";
  });
}

export default async function ResourcePage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Query> }) {
  const [{ resource: key }, query] = await Promise.all([params, searchParams]);
  const resource = getResource(key);
  if (!resource) notFound();
  const session = await requireSession();
  const canEdit = ROLE_RANK[session.role] >= ROLE_RANK[resource.writeRole];

  if (resource.singleton && resource.pageKey) {
    const page = await store().getPage(resource.pageKey);
    return (
      <>
        <PageHeader title={resource.title} description={resource.description} />
        {query.guardado ? <div className="mb-4"><Notice tone="green">Cambios guardados.</Notice></div> : null}
        <EditorForm resource={resource} canEdit={canEdit} pageData={page?.data} />
      </>
    );
  }

  const entries = sortEntries(resource.entryType ?? resource.key, await store().listEntries(resource.entryType ?? resource.key));
  return (
    <>
      <PageHeader
        title={resource.title}
        description={resource.description}
        actions={canEdit ? <ButtonLink href={`/admin/${resource.key}/new`}>Nuevo {resource.singular}</ButtonLink> : null}
      />
      <DataTable
        columns={resource.columns.map((column) => column.label)}
        rows={entries.map((entry) => ({
          id: entry.id,
          href: `/admin/${resource.key}/${entry.id}`,
          cells: cells(entry, resource.columns),
        }))}
      />
    </>
  );
}
