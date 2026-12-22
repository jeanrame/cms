import { collectionModules, site } from "@/cms/config";
import { siteSections } from "@/cms/sections";
import type { Role } from "@/cms/text";

export type Option = { value: string; label: string };

type FieldBase = {
  name: string;
  label: string;
  required?: boolean;
  help?: string;
  wide?: boolean;
  /** Los campos SEO se agrupan en su propia sección del formulario. */
  section?: "seo";
};

export type Field =
  | (FieldBase & { type: "text" | "textarea" | "slug" | "url" | "email"; i18n?: boolean; max?: number; rows?: number })
  | (FieldBase & { type: "number"; min?: number; max?: number })
  | (FieldBase & { type: "boolean"; defaultOn?: boolean })
  | (FieldBase & { type: "select"; options: Option[] })
  | (FieldBase & { type: "status" })
  | (FieldBase & { type: "datetime" })
  | (FieldBase & { type: "media"; kind?: "image" | "video" });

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
  help: "JPG, PNG, WebP o GIF. Máximo 8 MB. El texto alternativo se escribe debajo de la imagen.",
};

const SEO_FIELDS: Field[] = [
  {
    name: "seo_title",
    label: "Título en buscadores",
    type: "text",
    i18n: true,
    max: 70,
    section: "seo",
    help: "Si lo dejas vacío, el sitio usa el título visible. Unos 70 caracteres se leen mejor en Google.",
  },
  {
    name: "seo_description",
    label: "Descripción en buscadores",
    type: "textarea",
    i18n: true,
    max: 160,
    rows: 3,
    wide: true,
    section: "seo",
    help: "Si la dejas vacía, el sitio usa el resumen o el subtítulo. Unos 160 caracteres caben en el resultado.",
  },
];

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
    fields: [TITLE_FIELD, SLUG_FIELD, STATUS_FIELD, SUMMARY_FIELD, BODY_FIELD, COVER_FIELD, ...extra, ...SEO_FIELDS],
    columns: [{ key: "title", label: "Título" }, { key: "status", label: "Estado" }, ...columns],
  };
}

function builtInResources(): Resource[] {
  const resources: Resource[] = [
    {
      key: "inicio",
      title: "Inicio",
      singular: "inicio",
      description: "Texto, imagen y video de la portada. Debajo puedes cambiar el orden de lo que se adelanta en el inicio; es el mismo orden de cada sección.",
      group: "content",
      writeRole: "editor",
      singleton: true,
      pageKey: "home",
      fields: [
        { name: "eyebrow", label: "Antetítulo", type: "text", i18n: true, max: 80 },
        { ...TITLE_FIELD, help: "Frase principal de la portada." },
        { name: "subtitle", label: "Subtítulo", type: "textarea", i18n: true, max: 400, rows: 3, wide: true },
        COVER_FIELD,
        {
          name: "hero_video",
          label: "Video de inicio",
          type: "media",
          kind: "video",
          wide: true,
          help: "MP4 o WebM, hasta 20 MB. Si lo quitas, la portada vuelve a la imagen.",
        },
        ...SEO_FIELDS,
      ],
      columns: [],
    },
    {
      key: "secciones",
      title: "Secciones",
      singular: "secciones",
      description: "Cada interruptor muestra u oculta esa sección en el menú y en el sitio. Apagada, su página deja de estar disponible.",
      group: "content",
      writeRole: "editor",
      singleton: true,
      pageKey: "sections",
      fields: siteSections().map((section) => ({
        name: section.key,
        label: section.label,
        type: "boolean" as const,
        defaultOn: true,
        wide: true,
        help: section.href,
      })),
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
    {
      key: "seo",
      title: "SEO",
      singular: "SEO",
      description: "Cómo se presenta el sitio en Google y cuando alguien comparte el enlace.",
      group: "settings",
      writeRole: "admin",
      singleton: true,
      pageKey: "seo",
      fields: [
        {
          name: "title",
          label: "Título del sitio",
          type: "text",
          i18n: true,
          max: 70,
          help: "Sale en la pestaña del navegador y como título general en buscadores.",
        },
        {
          name: "description",
          label: "Descripción",
          type: "textarea",
          i18n: true,
          max: 160,
          rows: 3,
          wide: true,
          help: "El texto corto que aparece debajo del título en los resultados.",
        },
        {
          name: "cover",
          label: "Imagen al compartir",
          type: "media",
          wide: true,
          help: "Se muestra cuando el enlace se comparte en redes o mensajes.",
        },
      ],
      columns: [],
    },
  ];

  for (const module of collectionModules()) {
    if (module.entryType === "project") {
      resources.push(
        collectionResource(module, "Trabajos, obras o casos. El orden se cambia aquí o en Inicio. La portada muestra los tres primeros publicados.", [
          { name: "location", label: "Lugar", type: "text", max: 120 },
          { name: "year", label: "Año", type: "number", min: 1900, max: 2100 },
        ], [{ key: "location", label: "Lugar" }]),
      );
    } else if (module.entryType === "post") {
      resources.push(
        collectionResource(module, "Notas o artículos. El orden se cambia aquí o en Inicio. La portada muestra las dos primeras publicadas.", [
          { name: "published_at", label: "Fecha", type: "datetime", required: true },
        ], [{ key: "published_at", label: "Fecha" }]),
      );
    } else if (module.entryType === "event") {
      resources.push(
        collectionResource(module, "Agenda. El orden se cambia aquí o en Inicio. La portada muestra el primero publicado; la fecha solo informa cuándo es.", [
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
      resources.push(collectionResource(module, `Contenido de ${module.label.toLowerCase()}. El orden del listado se cambia en esta pantalla.`, [], []));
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
