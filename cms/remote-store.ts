import "server-only";

import { createSupabasePublicClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type { LeadStatus, Status } from "@/cms/text";
import type { AuditInput, Entry, EntryInput, Lead, MediaAsset, PageDoc } from "@/cms/types";

type Row = Record<string, unknown>;

function asEntry(row: Row): Entry {
  return {
    id: String(row.id),
    type: String(row.type),
    slug: String(row.slug),
    status: row.status as Status,
    sort: Number(row.sort ?? 0),
    coverId: row.cover_id ? String(row.cover_id) : null,
    data: (row.data as Record<string, unknown>) ?? {},
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function asLead(row: Row): Lead {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone ?? ""),
    message: String(row.message),
    status: row.status as LeadStatus,
    source: String(row.source ?? "contact"),
    createdAt: String(row.created_at),
  };
}

function asMedia(row: Row): MediaAsset {
  return {
    id: String(row.id),
    url: String(row.url),
    path: String(row.path),
    alt: String(row.alt ?? ""),
    mime: String(row.mime),
    createdAt: String(row.created_at),
  };
}

function message(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === "23505") return "Ya existe un registro con ese slug.";
  if (error.code === "23503") return "La imagen ya no está en la biblioteca.";
  return error.message || fallback;
}

async function client() {
  return createSupabaseServerClient();
}

export const remoteStore = {
  mode: "remote" as const,

  async listEntries(type: string) {
    const supabase = await client();
    const { data, error } = await supabase.from("cms_entries").select("*").eq("type", type).limit(1000);
    if (error) return [];
    return ((data ?? []) as Row[]).map(asEntry);
  },

  async listPublished(type: string) {
    const supabase = createSupabasePublicClient();
    const { data } = await supabase
      .from("cms_entries")
      .select("*")
      .eq("type", type)
      .eq("status", "published")
      .limit(1000);
    return ((data ?? []) as Row[]).map(asEntry);
  },

  async getEntry(id: string) {
    const supabase = await client();
    const { data } = await supabase.from("cms_entries").select("*").eq("id", id).maybeSingle();
    return data ? asEntry(data as Row) : null;
  },

  async getPublishedBySlug(type: string, slug: string) {
    const supabase = createSupabasePublicClient();
    const { data } = await supabase
      .from("cms_entries")
      .select("*")
      .eq("type", type)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    return data ? asEntry(data as Row) : null;
  },

  async saveEntry(input: EntryInput): Promise<{ ok: true; entry: Entry } | { ok: false; error: string }> {
    const supabase = await client();
    const payload = {
      type: input.type,
      slug: input.slug,
      status: input.status,
      sort: input.sort,
      cover_id: input.coverId,
      data: input.data,
      updated_at: new Date().toISOString(),
    };
    const query = input.id
      ? supabase.from("cms_entries").update(payload).eq("id", input.id).select("*").maybeSingle()
      : supabase.from("cms_entries").insert(payload).select("*").maybeSingle();
    const { data, error } = await query;
    if (error || !data) return { ok: false, error: message(error, "No se pudo guardar.") };
    return { ok: true, entry: asEntry(data as Row) };
  },

  async deleteEntry(id: string) {
    const supabase = await client();
    const { error } = await supabase.from("cms_entries").delete().eq("id", id);
    if (error) return { ok: false as const, error: message(error, "No se pudo eliminar.") };
    return { ok: true as const };
  },

  async saveOrder(type: string, ids: string[]) {
    const supabase = await client();
    for (let index = 0; index < ids.length; index += 1) {
      const { error } = await supabase.from("cms_entries").update({ sort: index }).eq("id", ids[index]).eq("type", type);
      if (error) return { ok: false as const, error: message(error, "No se pudo guardar el orden.") };
    }
    return { ok: true as const };
  },

  async getPage(key: string, options?: { public?: boolean }) {
    const supabase = options?.public ? createSupabasePublicClient() : await client();
    const { data } = await supabase.from("cms_pages").select("*").eq("key", key).maybeSingle();
    if (!data) return null;
    const row = data as Row;
    return { key, data: (row.data as Record<string, unknown>) ?? {}, updatedAt: String(row.updated_at) } satisfies PageDoc;
  },

  async savePage(key: string, data: Record<string, unknown>) {
    const supabase = await client();
    const { error } = await supabase.from("cms_pages").upsert({
      key,
      data,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false as const, error: message(error, "No se pudo guardar.") };
    return { ok: true as const };
  },

  async listLeads() {
    const supabase = await client();
    const { data } = await supabase.from("cms_leads").select("*").order("created_at", { ascending: false }).limit(1000);
    return ((data ?? []) as Row[]).map(asLead);
  },

  async saveLead(input: Omit<Lead, "id" | "createdAt" | "status"> & { status?: LeadStatus }) {
    const supabase = createSupabasePublicClient();
    const { error } = await supabase.from("cms_leads").insert({
      name: input.name,
      email: input.email,
      phone: input.phone,
      message: input.message,
      source: input.source,
      status: input.status ?? "new",
    });
    if (error) return { ok: false as const, error: "No se pudo enviar el mensaje." };
    return { ok: true as const };
  },

  async setLeadStatus(id: string, status: LeadStatus) {
    const supabase = await client();
    const { error } = await supabase.from("cms_leads").update({ status }).eq("id", id);
    if (error) return { ok: false as const, error: message(error, "No se pudo actualizar el mensaje.") };
    return { ok: true as const };
  },

  async deleteLead(id: string) {
    const supabase = await client();
    const { data, error } = await supabase.from("cms_leads").delete().eq("id", id).select("id");
    if (error) return { ok: false as const, error: message(error, "No se pudo eliminar el mensaje.") };
    if (!data?.length) return { ok: false as const, error: "No se pudo eliminar el mensaje." };
    return { ok: true as const };
  },

  async listMedia() {
    const supabase = await client();
    const { data } = await supabase.from("cms_media").select("*").order("created_at", { ascending: false }).limit(200);
    return ((data ?? []) as Row[]).map(asMedia);
  },

  async saveMedia(asset: MediaAsset & { createdBy?: string | null }) {
    const supabase = await client();
    const { error } = await supabase.from("cms_media").insert({
      id: asset.id,
      path: asset.path,
      url: asset.url,
      alt: asset.alt,
      mime: asset.mime,
      created_by: asset.createdBy ?? null,
    });
    if (error) return { ok: false as const, error: message(error, "No se pudo registrar el archivo.") };
    return { ok: true as const };
  },

  async updateMediaAlt(id: string, alt: string) {
    const supabase = await client();
    const { error } = await supabase.from("cms_media").update({ alt }).eq("id", id);
    if (error) return { ok: false as const, error: message(error, "No se pudo guardar el texto alternativo.") };
    return { ok: true as const };
  },

  async audit(input: AuditInput) {
    const supabase = await client();
    await supabase.from("cms_audit").insert({
      actor_id: input.actorId,
      action: input.action,
      resource: input.resource,
      record_id: input.recordId ?? null,
    });
  },
};
