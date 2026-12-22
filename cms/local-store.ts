import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { site } from "@/cms/config";
import type { AuditInput, Entry, EntryInput, Lead, MediaAsset, PageDoc } from "@/cms/types";
import type { LeadStatus } from "@/cms/text";

type FileShape = {
  entries: Entry[];
  pages: Record<string, PageDoc>;
  leads: Lead[];
  media: MediaAsset[];
  audit: (AuditInput & { id: string; createdAt: string })[];
};

const filePath = path.join(process.cwd(), "data", "cms.json");

function now() {
  return new Date().toISOString();
}

function seed(): FileShape {
  const stamp = now();
  return {
    entries: [
      {
        id: crypto.randomUUID(),
        type: "project",
        slug: "proyecto-ejemplo",
        status: "published",
        sort: 0,
        coverId: null,
        data: {
          title: { [site.locale]: "Proyecto de ejemplo" },
          summary: { [site.locale]: "Bórralo cuando cargues el contenido real del sitio." },
          body: {
            [site.locale]:
              "Este registro muestra cómo se publica un proyecto.\n\nEl texto sale del panel, en Contenido.",
          },
          location: "Ciudad de México",
          year: new Date().getFullYear(),
        },
        createdAt: stamp,
        updatedAt: stamp,
      },
    ],
    pages: {
      settings: {
        key: "settings",
        data: {
          site_name: site.name,
          tagline: { [site.locale]: "Edita esta frase en Ajustes del sitio." },
          email: "hola@ejemplo.com",
          phone: "",
          address: "",
          instagram: "",
          linkedin: "",
        },
        updatedAt: stamp,
      },
      home: {
        key: "home",
        data: {
          eyebrow: { [site.locale]: "Plantilla" },
          title: { [site.locale]: "Un sitio, un panel." },
          subtitle: { [site.locale]: "Cambia este texto desde Inicio, en el CMS." },
          cover: null,
        },
        updatedAt: stamp,
      },
    },
    leads: [],
    media: [],
    audit: [],
  };
}

async function read(): Promise<FileShape> {
  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as FileShape;
  } catch {
    const initial = seed();
    try {
      await write(initial);
    } catch {
      // En un servidor sin disco escribible el modo local solo muestra el ejemplo.
    }
    return initial;
  }
}

async function write(data: FileShape) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
  return true;
}

export const localStore = {
  mode: "local" as const,

  async listEntries(type: string) {
    const data = await read();
    return data.entries.filter((entry) => entry.type === type);
  },

  async getEntry(id: string) {
    const data = await read();
    return data.entries.find((entry) => entry.id === id) ?? null;
  },

  async saveEntry(input: EntryInput): Promise<{ ok: true; entry: Entry } | { ok: false; error: string }> {
    const data = await read();
    const clash = data.entries.find(
      (entry) => entry.type === input.type && entry.slug === input.slug && entry.id !== input.id,
    );
    if (clash) return { ok: false, error: "Ya existe un registro con ese slug." };
    const stamp = now();
    if (input.id) {
      const index = data.entries.findIndex((entry) => entry.id === input.id);
      if (index < 0) return { ok: false, error: "Ese registro ya no existe." };
      const entry: Entry = { ...data.entries[index], ...input, id: input.id, updatedAt: stamp };
      data.entries[index] = entry;
      await write(data);
      return { ok: true, entry };
    }
    const entry: Entry = {
      id: crypto.randomUUID(),
      type: input.type,
      slug: input.slug,
      status: input.status,
      sort: input.sort,
      coverId: input.coverId,
      data: input.data,
      createdAt: stamp,
      updatedAt: stamp,
    };
    data.entries.unshift(entry);
    await write(data);
    return { ok: true, entry };
  },

  async deleteEntry(id: string) {
    const data = await read();
    data.entries = data.entries.filter((entry) => entry.id !== id);
    await write(data);
  },

  async saveOrder(type: string, ids: string[]) {
    const data = await read();
    const rank = new Map(ids.map((id, index) => [id, index]));
    const stamp = now();
    for (const entry of data.entries) {
      if (entry.type !== type) continue;
      const next = rank.get(entry.id);
      if (next === undefined) continue;
      entry.sort = next;
      entry.updatedAt = stamp;
    }
    await write(data);
    return { ok: true as const };
  },

  async getPage(key: string) {
    const data = await read();
    return data.pages[key] ?? null;
  },

  async savePage(key: string, pageData: Record<string, unknown>) {
    const data = await read();
    data.pages[key] = { key, data: pageData, updatedAt: now() };
    await write(data);
  },

  async listLeads() {
    const data = await read();
    return [...data.leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async saveLead(input: Omit<Lead, "id" | "createdAt" | "status"> & { status?: LeadStatus }) {
    const data = await read();
    data.leads.unshift({
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email,
      phone: input.phone,
      message: input.message,
      source: input.source,
      status: input.status ?? "new",
      createdAt: now(),
    });
    await write(data);
  },

  async setLeadStatus(id: string, status: LeadStatus) {
    const data = await read();
    const lead = data.leads.find((item) => item.id === id);
    if (!lead) return;
    lead.status = status;
    await write(data);
  },

  async deleteLead(id: string) {
    const data = await read();
    const next = data.leads.filter((item) => item.id !== id);
    if (next.length === data.leads.length) return { ok: false as const, error: "Ese mensaje ya no existe." };
    data.leads = next;
    await write(data);
    return { ok: true as const };
  },

  async listMedia() {
    const data = await read();
    return [...data.media].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async saveMedia(asset: MediaAsset & { createdBy?: string | null }) {
    const data = await read();
    data.media.unshift({
      id: asset.id,
      url: asset.url,
      path: asset.path,
      alt: asset.alt,
      mime: asset.mime,
      createdAt: asset.createdAt,
    });
    await write(data);
    return { ok: true as const };
  },

  async updateMediaAlt(id: string, alt: string) {
    const data = await read();
    const asset = data.media.find((item) => item.id === id);
    if (!asset) return { ok: false as const, error: "Esa imagen ya no está en la biblioteca." };
    asset.alt = alt;
    await write(data);
    return { ok: true as const };
  },

  async audit(input: AuditInput) {
    const data = await read();
    data.audit.unshift({ ...input, id: crypto.randomUUID(), createdAt: now() });
    data.audit = data.audit.slice(0, 200);
    await write(data);
  },
};
