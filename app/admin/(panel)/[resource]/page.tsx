import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorForm } from "@/components/admin/editor-form";
import { OrderList } from "@/components/admin/order-list";
import { orderRow } from "@/components/admin/order-rows";
import { ButtonLink, PageHeader } from "@/components/admin/ui";
import { collectionModules } from "@/cms/config";
import { homePreviewCount } from "@/cms/home";
import { getResource } from "@/cms/resources";
import { requireSession } from "@/cms/session";
import { sortEntries, store } from "@/cms/store";
import { ROLE_RANK } from "@/cms/text";

type Params = { resource: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { resource: key } = await params;
  return { title: getResource(key)?.title ?? "CMS" };
}

export default async function ResourcePage({ params }: { params: Promise<Params> }) {
  const { resource: key } = await params;
  const resource = getResource(key);
  if (!resource) notFound();
  const session = await requireSession();
  const canEdit = ROLE_RANK[session.role] >= ROLE_RANK[resource.writeRole];

  if (resource.singleton && resource.pageKey) {
    const page = await store().getPage(resource.pageKey);
    const homeLists =
      resource.key === "inicio"
        ? await Promise.all(
            collectionModules().map(async (module) => ({
              module,
              entries: sortEntries(module.entryType, await store().listEntries(module.entryType)),
            })),
          )
        : [];
    return (
      <>
        <PageHeader
          title={resource.title}
          description={resource.description}
          actions={
            resource.key === "inicio" ? (
              <ButtonLink href="/" variant="outline" target="_blank" rel="noopener noreferrer">
                Ver página
              </ButtonLink>
            ) : null
          }
        />
        <EditorForm resource={resource} canEdit={canEdit} pageData={page?.data} />
        {homeLists.map(({ module, entries }) => {
          const count = homePreviewCount(module.entryType);
          const ahead = count === 1 ? "se ve el primero publicado" : `se ven los ${count} primeros publicados`;
          return (
            <section key={module.key} className="mt-10">
              <h2 className="text-base font-semibold text-zinc-900">{module.label}</h2>
              <p className="mt-1 mb-4 max-w-2xl text-sm text-zinc-500">
                Mismo orden que en {module.label}. En la portada {ahead}.
              </p>
              <OrderList
                resourceKey={module.key}
                rows={entries.map((entry) => orderRow(entry, module.key, module.path))}
                canEdit={canEdit}
                emptyLabel={`Todavía no hay ${module.label.toLowerCase()}.`}
              />
            </section>
          );
        })}
      </>
    );
  }

  const entries = sortEntries(resource.entryType ?? resource.key, await store().listEntries(resource.entryType ?? resource.key));
  return (
    <>
      <PageHeader
        title={resource.title}
        description={resource.description}
        actions={
          <>
            {resource.publicBase ? (
              <ButtonLink href={resource.publicBase} variant="outline" target="_blank" rel="noopener noreferrer">
                Ver página
              </ButtonLink>
            ) : null}
            {canEdit ? <ButtonLink href={`/admin/${resource.key}/new`}>Nuevo {resource.singular}</ButtonLink> : null}
          </>
        }
      />
      <OrderList
        resourceKey={resource.key}
        rows={entries.map((entry) => orderRow(entry, resource.key, resource.publicBase))}
        canEdit={canEdit}
        emptyLabel={`Todavía no hay ${resource.title.toLowerCase()}.`}
      />
    </>
  );
}
