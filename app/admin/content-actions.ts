"use server";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { collectionModules, site } from "@/cms/config";
import { getResource } from "@/cms/resources";
import { requireSession } from "@/cms/session";
import { store } from "@/cms/store";
import { ROLE_RANK, type LeadStatus } from "@/cms/text";
import { parseResource, type ActionResult } from "@/cms/validate";
import { SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const IMAGE_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const VIDEO_MIME: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

const IMAGE_MAX_BYTES = 8 * 1024 * 1024;
const VIDEO_MAX_BYTES = 20 * 1024 * 1024;

function asError(result: unknown): { ok: false; error: string } | null {
  if (result && typeof result === "object" && "ok" in result && result.ok === false && "error" in result) {
    return { ok: false, error: String(result.error) };
  }
  return null;
}

function refresh(paths: string[]) {
  for (const pathname of paths) revalidatePath(pathname);
}

function contentPaths(base?: string, slug?: string) {
  const paths = ["/", "/admin"];
  if (base) {
    paths.push(base);
    if (slug) paths.push(`${base}/${slug}`);
  }
  return paths;
}

async function editorSession(resourceKey: string) {
  const session = await requireSession();
  const resource = getResource(resourceKey);
  if (!resource) return { error: { ok: false as const, error: "Ese apartado no existe." } };
  if (ROLE_RANK[session.role] < ROLE_RANK[resource.writeRole]) {
    return { error: { ok: false as const, error: "No tienes permiso para editar esto." } };
  }
  return { session, resource };
}

export async function saveDocument(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const resourceKey = String(formData.get("resource") ?? "");
  const gate = await editorSession(resourceKey);
  if (gate.error || !gate.resource || !gate.session) return gate.error ?? { ok: false, error: "No se pudo guardar." };
  const parsed = parseResource(gate.resource, formData);
  if (!parsed.ok) return parsed;

  if ("data" in parsed && gate.resource.singleton && gate.resource.pageKey) {
    const saved = await store().savePage(gate.resource.pageKey, parsed.data);
    const error = asError(saved);
    if (error) return error;
    await store().audit({
      actorId: gate.session.mode === "remote" ? gate.session.userId : null,
      action: "save-page",
      resource: gate.resource.key,
      recordId: gate.resource.pageKey,
    });
    const paths = contentPaths();
    if (gate.resource.pageKey === "sections") {
      for (const module of collectionModules()) paths.push(module.path);
      if (site.modules.leads.enabled) paths.push(site.modules.leads.path);
      paths.push("/sitemap.xml");
    }
    refresh(paths);
    await rememberAlt(parsed.data);
    redirect(`/admin/${gate.resource.key}?aviso=guardado`);
  }

  if (!("entry" in parsed)) return { ok: false, error: "No se pudo leer el formulario." };
  if (parsed.entry.id) {
    const current = await store().getEntry(parsed.entry.id);
    if (current) parsed.entry.sort = current.sort;
  } else {
    const existing = await store().listEntries(parsed.entry.type);
    parsed.entry.sort = existing.reduce((max, item) => Math.max(max, item.sort), -1) + 1;
  }
  const saved = await store().saveEntry(parsed.entry);
  if (!saved.ok) return saved;
  await store().audit({
    actorId: gate.session.mode === "remote" ? gate.session.userId : null,
    action: "save-entry",
    resource: gate.resource.key,
    recordId: saved.entry.id,
  });
  refresh([...contentPaths(gate.resource.publicBase, saved.entry.slug), `/admin/${gate.resource.key}`]);
  await rememberAlt(parsed.entry.data);
  redirect(`/admin/${gate.resource.key}/${saved.entry.id}?aviso=guardado`);
}

async function rememberAlt(data: Record<string, unknown>) {
  const cover = data.cover;
  if (!cover || typeof cover !== "object") return;
  const record = cover as Record<string, unknown>;
  if (typeof record.id !== "string" || !record.id) return;
  const alt = typeof record.alt === "string" ? record.alt.slice(0, 180) : "";
  await store().updateMediaAlt(record.id, alt);
}

export async function saveOrder(resourceKey: string, ids: string[]): Promise<ActionResult> {
  const gate = await editorSession(resourceKey);
  if (gate.error || !gate.resource?.entryType || !gate.session) {
    return gate.error ?? { ok: false, error: "No se puede ordenar esta lista." };
  }
  if (!ids.every((id) => typeof id === "string" && id.length > 0)) {
    return { ok: false, error: "El orden no es válido." };
  }
  const saved = await store().saveOrder(gate.resource.entryType, ids);
  const error = asError(saved);
  if (error) return error;
  await store().audit({
    actorId: gate.session.mode === "remote" ? gate.session.userId : null,
    action: "save-order",
    resource: gate.resource.key,
  });
  refresh(contentPaths(gate.resource.publicBase));
  return { ok: true };
}

export async function saveMediaAlt(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requireSession();
  if (ROLE_RANK[session.role] < ROLE_RANK.editor) return { ok: false, error: "No tienes permiso para editar archivos." };
  const id = String(formData.get("id") ?? "");
  const alt = String(formData.get("alt") ?? "").trim().slice(0, 180);
  if (!id) return { ok: false, error: "Falta la imagen." };
  const saved = await store().updateMediaAlt(id, alt);
  const error = asError(saved);
  if (error) return error;
  revalidatePath("/admin/medios");
  return { ok: true };
}

export async function deleteDocument(formData: FormData) {
  const resourceKey = String(formData.get("resource") ?? "");
  const id = String(formData.get("id") ?? "");
  const gate = await editorSession(resourceKey);
  if (gate.error || !gate.resource) redirect("/admin");
  const current = await store().getEntry(id);
  const removed = await store().deleteEntry(id);
  const error = asError(removed);
  if (error) redirect(`/admin/${gate.resource.key}/${id}?error=${encodeURIComponent(error.error)}`);
  await store().audit({
    actorId: gate.session?.mode === "remote" ? gate.session.userId : null,
    action: "delete-entry",
    resource: gate.resource.key,
    recordId: id,
  });
  refresh(contentPaths(gate.resource.publicBase, current?.slug));
  redirect(`/admin/${gate.resource.key}?aviso=eliminado`);
}

export async function uploadMedia(formData: FormData): Promise<
  { ok: true; id: string; url: string; alt: string } | { ok: false; error: string }
> {
  const session = await requireSession();
  if (ROLE_RANK[session.role] < ROLE_RANK.editor) return { ok: false, error: "No tienes permiso para subir archivos." };
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Elige un archivo." };
  const extension = IMAGE_MIME[file.type] ?? VIDEO_MIME[file.type];
  if (!extension) return { ok: false, error: "Usa JPG, PNG, WebP, GIF, MP4 o WebM." };
  const video = file.type in VIDEO_MIME;
  if (file.size > (video ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES)) {
    return { ok: false, error: video ? "El video pesa más de 20 MB." : "El archivo pesa más de 8 MB." };
  }
  const alt = String(formData.get("alt") ?? "").slice(0, 180);
  const id = crypto.randomUUID();
  const filename = `${id}${extension}`;

  if (!isSupabaseConfigured) {
    const directory = path.join(process.cwd(), "public", "uploads");
    try {
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, filename), Buffer.from(await file.arrayBuffer()));
    } catch {
      return { ok: false, error: "No se pudo guardar el archivo en este servidor." };
    }
    const asset = { id, url: `/uploads/${filename}`, path: filename, alt, mime: file.type, createdAt: new Date().toISOString(), createdBy: null };
    const saved = await store().saveMedia(asset);
    const failure = asError(saved);
    if (failure) return failure;
    return { ok: true, id, url: asset.url, alt };
  }

  const supabase = await createSupabaseServerClient();
  const storagePath = `${id}/${filename}`;
  const { error } = await supabase.storage.from("cms-media").upload(storagePath, Buffer.from(await file.arrayBuffer()), {
    contentType: file.type,
    upsert: false,
  });
  if (error) return { ok: false, error: "No se pudo subir el archivo." };
  const url = `${SUPABASE_URL}/storage/v1/object/public/cms-media/${storagePath}`;
  const saved = await store().saveMedia({
    id,
    url,
    path: storagePath,
    alt,
    mime: file.type,
    createdAt: new Date().toISOString(),
    createdBy: session.userId,
  });
  const failure = asError(saved);
  if (failure) return failure;
  return { ok: true, id, url, alt };
}

export async function registerUploadedMedia(input: {
  id: string;
  mime: string;
  alt: string;
}): Promise<{ ok: true; id: string; url: string; alt: string } | { ok: false; error: string }> {
  const session = await requireSession();
  if (ROLE_RANK[session.role] < ROLE_RANK.editor) return { ok: false, error: "No tienes permiso para subir archivos." };
  const extension = VIDEO_MIME[input.mime];
  if (!extension) return { ok: false, error: "Usa MP4 o WebM." };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.id)) {
    return { ok: false, error: "No se pudo registrar el video." };
  }
  if (!isSupabaseConfigured) return { ok: false, error: "El almacenamiento no está disponible." };
  const alt = input.alt.slice(0, 180);
  const filename = `${input.id}${extension}`;
  const storagePath = `${input.id}/${filename}`;
  const url = `${SUPABASE_URL}/storage/v1/object/public/cms-media/${storagePath}`;
  const saved = await store().saveMedia({
    id: input.id,
    url,
    path: storagePath,
    alt,
    mime: input.mime,
    createdAt: new Date().toISOString(),
    createdBy: session.mode === "remote" ? session.userId : null,
  });
  const failure = asError(saved);
  if (failure) return failure;
  return { ok: true, id: input.id, url, alt };
}

export async function setLeadStatus(formData: FormData) {
  const session = await requireSession();
  if (!site.modules.leads.enabled) redirect("/admin");
  if (ROLE_RANK[session.role] < ROLE_RANK.editor) redirect("/admin/leads");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (status !== "new" && status !== "contacted" && status !== "closed") redirect("/admin/leads");
  const saved = await store().setLeadStatus(id, status as LeadStatus);
  const error = asError(saved);
  if (error) redirect(`/admin/leads?error=${encodeURIComponent(error.error)}`);
  await store().audit({
    actorId: session.mode === "remote" ? session.userId : null,
    action: "lead-status",
    resource: "leads",
    recordId: id,
  });
  redirect("/admin/leads?aviso=mensaje");
}

export async function deleteLead(formData: FormData) {
  const session = await requireSession();
  if (!site.modules.leads.enabled) redirect("/admin");
  if (ROLE_RANK[session.role] < ROLE_RANK.editor) redirect("/admin/leads");
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    redirect("/admin/leads?error=" + encodeURIComponent("Ese mensaje ya no existe."));
  }
  const saved = await store().deleteLead(id);
  const error = asError(saved);
  if (error) redirect(`/admin/leads?error=${encodeURIComponent(error.error)}`);
  await store().audit({
    actorId: session.mode === "remote" ? session.userId : null,
    action: "delete-lead",
    resource: "leads",
    recordId: id,
  });
  refresh(["/admin/leads", "/admin"]);
  redirect("/admin/leads?aviso=eliminado");
}

export async function createLead(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  if (!site.modules.leads.enabled) return { ok: false, error: "El formulario de contacto no está activo." };
  const { readSections } = await import("@/cms/content");
  const { sectionIsOn } = await import("@/cms/sections");
  if (!sectionIsOn(await readSections(), "leads")) return { ok: false, error: "El formulario de contacto no está activo." };
  if (String(formData.get("company") ?? "").trim()) redirect("/contacto?enviado=1");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (name.length < 1 || name.length > 160) return { ok: false, error: "Escribe tu nombre." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Escribe un correo válido." };
  if (message.length < 1 || message.length > 5000) return { ok: false, error: "Escribe un mensaje." };
  const saved = await store().saveLead({ name, email, phone: phone.slice(0, 40), message, source: "contact" });
  const error = asError(saved);
  if (error) return error;
  revalidatePath("/admin/leads");
  redirect("/contacto?enviado=1");
}
