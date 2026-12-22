import { site } from "@/cms/config";
import type { Field, Resource } from "@/cms/resources";
import { slugify, type Status } from "@/cms/text";
import type { EntryInput } from "@/cms/types";

export type ActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true } & T)
  | { ok: false; error: string };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STATUSES = new Set<Status>(["draft", "published", "archived"]);

function read(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function localized(formData: FormData, name: string) {
  const value: Record<string, string> = {};
  for (const locale of site.locales) {
    value[locale] = read(formData, `${name}__${locale}`);
  }
  return value;
}

function primaryText(value: Record<string, string>) {
  return value[site.locale] ?? "";
}

function checkText(field: Field, value: string) {
  if (field.type !== "text" && field.type !== "textarea" && field.type !== "slug" && field.type !== "url" && field.type !== "email") {
    return null;
  }
  if (field.required && !value) return `${field.label} es obligatorio.`;
  if (field.type !== "slug" && "max" in field && field.max && value.length > field.max) {
    return `${field.label} admite máximo ${field.max} caracteres.`;
  }
  if (value && field.type === "slug" && !SLUG.test(value)) return "El slug solo usa minúsculas, números y guiones.";
  if (value && field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Escribe un correo válido.";
  if (value && field.type === "url" && !/^https?:\/\/\S+$/.test(value)) return `${field.label} tiene que empezar con https://.`;
  return null;
}

export function parseResource(resource: Resource, formData: FormData): ActionResult<{ entry: EntryInput } | { data: Record<string, unknown> }> {
  const data: Record<string, unknown> = {};
  let slug = "";
  let status: Status = "draft";
  let sort = 0;
  let coverId: string | null = null;

  for (const field of resource.fields) {
    if (field.type === "status") {
      const value = read(formData, field.name);
      if (!STATUSES.has(value as Status)) return { ok: false, error: "Elige un estado." };
      status = value as Status;
      continue;
    }

    if (field.type === "boolean") {
      data[field.name] = read(formData, field.name) === "1";
      continue;
    }

    if (field.type === "number") {
      const raw = read(formData, field.name);
      if (!raw) {
        if (field.name === "sort") sort = 0;
        else if (field.required) return { ok: false, error: `${field.label} es obligatorio.` };
        else data[field.name] = null;
        continue;
      }
      const value = Number(raw);
      if (!Number.isFinite(value)) return { ok: false, error: `${field.label} tiene que ser un número.` };
      if (field.min !== undefined && value < field.min) return { ok: false, error: `${field.label}: mínimo ${field.min}.` };
      if (field.max !== undefined && value > field.max) return { ok: false, error: `${field.label}: máximo ${field.max}.` };
      if (field.name === "sort") sort = value;
      else data[field.name] = value;
      continue;
    }

    if (field.type === "media") {
      const id = read(formData, `${field.name}__id`);
      const url = read(formData, `${field.name}__url`);
      const alt = read(formData, `${field.name}__alt`);
      if (alt.length > 180) return { ok: false, error: "El texto alternativo admite máximo 180 caracteres." };
      if (field.required && !url) return { ok: false, error: `${field.label} es obligatorio.` };
      data[field.name] = url ? { id, url, alt } : null;
      if (field.name === "cover") coverId = id || null;
      continue;
    }

    if (field.type === "datetime") {
      const value = read(formData, field.name);
      if (field.required && !value) return { ok: false, error: `${field.label} es obligatorio.` };
      if (value && Number.isNaN(new Date(value).getTime())) return { ok: false, error: `${field.label} no es una fecha válida.` };
      data[field.name] = value ? new Date(value).toISOString() : null;
      continue;
    }

    if ("i18n" in field && field.i18n) {
      const value = localized(formData, field.name);
      const error = checkText(field, primaryText(value));
      if (error) return { ok: false, error };
      for (const locale of site.locales) {
        const message = checkText({ ...field, required: false }, value[locale] ?? "");
        if (message) return { ok: false, error: message };
      }
      if (field.name === "title" && !resource.singleton && !read(formData, "slug")) {
        slug = slugify(primaryText(value));
      }
      data[field.name] = value;
      continue;
    }

    const value = field.type === "slug" ? slugify(read(formData, field.name)) : read(formData, field.name);
    if (field.type === "slug") {
      slug = value || slug;
      const error = checkText({ ...field, required: true }, slug);
      if (error) return { ok: false, error };
      continue;
    }
    const error = checkText(field, value);
    if (error) return { ok: false, error };
    data[field.name] = value;
  }

  if (resource.singleton) return { ok: true, data };

  if (!slug) return { ok: false, error: "El slug es obligatorio." };
  return {
    ok: true,
    entry: {
      id: read(formData, "id") || undefined,
      type: resource.entryType ?? resource.key,
      slug,
      status,
      sort,
      coverId,
      data,
    },
  };
}

export function datetimeLocal(value: unknown) {
  if (typeof value !== "string" || !value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
