import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorForm } from "@/components/admin/editor-form";
import { PageHeader } from "@/components/admin/ui";
import { getResource } from "@/cms/resources";
import { requireSession } from "@/cms/session";
import { ROLE_RANK } from "@/cms/text";

type Params = { resource: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { resource: key } = await params;
  const resource = getResource(key);
  return { title: resource ? `Nuevo ${resource.singular}` : "CMS" };
}

export default async function NewResourcePage({ params }: { params: Promise<Params> }) {
  const { resource: key } = await params;
  const resource = getResource(key);
  if (!resource || resource.singleton) notFound();
  const session = await requireSession();
  const canEdit = ROLE_RANK[session.role] >= ROLE_RANK[resource.writeRole];
  return (
    <>
      <PageHeader title={`Nuevo ${resource.singular}`} description={resource.description} />
      <EditorForm resource={resource} canEdit={canEdit} />
    </>
  );
}
