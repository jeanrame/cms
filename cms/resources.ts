import { collectionModules, site } from "@/cms/config";
import type { Role } from "@/cms/text";

export type Option = { value: string; label: string };

type FieldBase = {
  name: string;
  label: string;
  required?: boolean;
  help?: string;
  wide?: boolean;
};

export type Field =
  | (FieldBase & { type: "text" | "textarea" | "slug" | "url" | "email"; i18n?: boolean; max?: number; rows?: number })
  | (FieldBase & { type: "number"; min?: number; max?: number })
  | (FieldBase & { type: "boolean" })
  | (FieldBase & { type: "select"; options: Option[] })
  | (FieldBase & { type: "status" })
  | (FieldBase & { type: "datetime" })
  | (FieldBase & { type: "media" });

export type Column = { key: string; label: string };

export type Resource = {
  key: string;
  title: string;
  singular: string;
  description: string;
  group: "content" | "settings";
  writeRole: Extract<Role, "editor" | "admin">;
  fields: Field[];
  columns: Column[];
  singleton?: boolean;
  pageKey?: string;
  entryType?: string;
  publicBase?: string;
};

const STATUS_FIELD: Field = {
  name: "status",
  label: "Estado",
  type: "status",
  required: true,
  help: "Solo lo publicado se ve en el sitio.",
};

const SORT_FIELD: Field = {
  name: "sort",
  label: "Orden",
  type: "number",
  min: 0,
  help: "El número más bajo aparece primero.",
};

const TITLE_FIELD: Field = {
  name: "title",
  label: "Título",
  type: "text",
  i18n: true,
  required: true,
  max: 200,
};

const SLUG_FIELD: Field = {
  name: "slug",
  label: "Slug (URL)",
  type: "slug",
  required: true,
  help: "Si lo dejas vacío, se arma con el título.",
};

const SUMMARY_FIELD: Field = {
  name: "summary",
  label: "Resumen",
  type: "textarea",
  i18n: true,
  max: 600,
  rows: 3,
  wide: true,
  help: "Texto corto para listados y SEO.",
};

const BODY_FIELD: Field = {
  name: "body",
  label: "Texto",
  type: "textarea",
  i18n: true,
  max: 20000,
  rows: 12,
  wide: true,
  help: "Una línea en blanco separa párrafos.",
};

const COVER_FIELD: Field = {
  name: "cover",
  label: "Portada",
  type: "media",
  wide: true,
  help: "JPG, PNG, WebP o GIF. Máximo 8 MB.",
};

function collectionResource(
  module: ReturnType<typeof collectionModules>[number],
  description: string,
  extra: Field[],
  columns: Column[],
): Resource {
  return {
    key: module.key,
    title: module.label,
    singular: module.singular,
    description,
    group: "content",
    writeRole: "editor",
    entryType: module.entryType,
    publicBase: module.path,
    fields: [TITLE_FIELD, SLUG_FIELD, STATUS_FIELD, SUMMARY_FIELD, BODY_FIELD, COVER_FIELD, ...extra, SORT_FIELD],
    columns: [{ key: "title", label: "Título" }, { key: "status", label: "Estado" }, ...columns],
  };
}

function builtInResources(): Resource[] {
  const resources: Resource[] = [
    {
      key: "inicio",
      title: "Inicio",
      singular: "inicio",
      description: "Hero de la portada. El resto de la portada sale de los módulos activos.",
      group: "content",
      writeRole: "editor",
      singleton: true,
      pageKey: "home",
      fields: [
        { name: "eyebrow", label: "Antetítulo", type: "text", i18n: true, max: 80 },
        { ...TITLE_FIELD, help: "Frase principal de la portada." },
        { name: "subtitle", label: "Subtítulo", type: "textarea", i18n: true, max: 400, rows: 3, wide: true },
        COVER_FIELD,
      ],
      columns: [],
    },
    {
      key: "ajustes",
      title: "Ajustes del sitio",
      singular: "ajustes",
      description: "Nombre, contacto y redes. El pie y el encabezado leen estos datos.",
      group: "settings",
      writeRole: "admin",
      singleton: true,
      pageKey: "settings",
      fields: [
        { name: "site_name", label: "Nombre del sitio", type: "text", required: true, max: 80 },
        { name: "tagline", label: "Frase", type: "textarea", i18n: true, max: 240, rows: 2, wide: true },
        { name: "email", label: "Correo de contacto", type: "email" },
        { name: "phone", label: "Teléfono", type: "text", max: 40 },
        { name: "address", label: "Dirección", type: "text", max: 200, wide: true },
        { name: "instagram", label: "Instagram", type: "url", help: "URL completa, con https://." },
        { name: "linkedin", label: "LinkedIn", type: "url" },
      ],
      columns: [],
    },
  ];

  for (const module of collectionModules()) {
    if (module.entryType === "project") {
      resources.push(
        collectionResource(module, "Trabajos, obras o casos que se listan en el sitio.", [
          { name: "location", label: "Lugar", type: "text", max: 120 },
          { name: "year", label: "Año", type: "number", min: 1900, max: 2100 },
          { name: "featured", label: "Destacado en la portada", type: "boolean" },
        ], [{ key: "location", label: "Lugar" }]),
      );
    } else if (module.entryType === "post") {
      resources.push(
        collectionResource(module, "Notas o artículos. El orden de publicación usa la fecha.", [
          { name: "published_at", label: "Fecha", type: "datetime", required: true },
        ], [{ key: "published_at", label: "Fecha" }]),
      );
    } else if (module.entryType === "event") {
      resources.push(
        collectionResource(module, "Agenda. En el sitio se ordenan por la fecha de inicio.", [
          { name: "starts_at", label: "Inicio", type: "datetime", required: true },
          { name: "ends_at", label: "Fin", type: "datetime" },
          { name: "city", label: "Ciudad", type: "text", max: 120 },
          { name: "venue", label: "Lugar", type: "text", max: 200, wide: true },
        ], [
          { key: "starts_at", label: "Inicio" },
          { key: "city", label: "Ciudad" },
        ]),
      );
    } else {
      resources.push(collectionResource(module, `Contenido de ${module.label.toLowerCase()}.`, [], []));
    }
  }

  return resources;
}

export function resources() {
  return builtInResources();
}

export function getResource(key: string) {
  return resources().find((resource) => resource.key === key) ?? null;
}

export function siteNameFrom(data: Record<string, unknown> | undefined) {
  const value = data?.site_name;
  return typeof value === "string" && value.trim() ? value.trim() : site.name;
}
