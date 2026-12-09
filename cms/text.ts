import { site, type Locale } from "@/cms/config";

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function text(value: unknown, locale: string = site.locale): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const record = value as Record<string, unknown>;
  const preferred = record[locale];
  if (typeof preferred === "string" && preferred.trim()) return preferred;
  for (const item of Object.values(record)) {
    if (typeof item === "string" && item.trim()) return item;
  }
  return "";
}

export function paragraphs(value: string) {
  return value
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export type MediaValue = { id: string; url: string; alt: string };

export function mediaValue(value: unknown): MediaValue | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.url !== "string" || !record.url) return null;
  return {
    id: typeof record.id === "string" ? record.id : "",
    url: record.url,
    alt: typeof record.alt === "string" ? record.alt : "",
  };
}

export function formatWhen(value: unknown) {
  if (typeof value !== "string" || !value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatDate(value: unknown) {
  if (typeof value !== "string" || !value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(date);
}

export const STATUS_LABELS = {
  draft: "Borrador",
  published: "Publicado",
  archived: "Archivado",
} as const;

export const LEAD_LABELS = {
  new: "Nuevo",
  contacted: "Contactado",
  closed: "Cerrado",
} as const;

export type Status = keyof typeof STATUS_LABELS;
export type LeadStatus = keyof typeof LEAD_LABELS;
export type Role = "viewer" | "editor" | "admin";

export const ROLE_LABELS: Record<Role, string> = {
  viewer: "Lector",
  editor: "Editor",
  admin: "Administrador",
};

export const ROLE_RANK: Record<Role, number> = { viewer: 1, editor: 2, admin: 3 };

export function canWrite(role: Role) {
  return ROLE_RANK[role] >= ROLE_RANK.editor;
}

export function isLocale(value: string): value is Locale {
  return (site.locales as readonly string[]).includes(value);
}
