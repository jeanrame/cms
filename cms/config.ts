/**
 * Identidad del sitio. Al replicar la plantilla, este es el primer archivo que se edita:
 * nombre, idiomas y qué módulos aparecen en el panel y en la navegación pública.
 *
 * Un módulo de colección no necesita una tabla nueva. El tipo (`entryType`) se guarda
 * en `cms_entries`. La ruta pública la resuelve `app/(site)/[section]`.
 */

export type CollectionModule = {
  enabled: boolean;
  /** Nombre en el menú público y en el panel. */
  label: string;
  /** Singular, para «Nuevo proyecto». */
  singular: string;
  /** Ruta pública. Tiene que empezar con / y no chocar con /contacto. */
  path: string;
  /** Valor de `cms_entries.type`. Estable: no lo cambies después de cargar contenido. */
  entryType: string;
};

export const site = {
  name: "Sitio",
  description: "Plantilla de CMS para sitios web.",
  /** Idioma con el que se pinta el sitio público. */
  locale: "es",
  /**
   * Idiomas que el panel pide al editor.
   * Con solo «es», cada texto es un campo. Añade «en» (u otro) para capturar traducciones,
   * como en el CMS de IHO, sin cambiar el esquema.
   */
  locales: ["es"] as const,
  modules: {
    projects: {
      enabled: true,
      label: "Proyectos",
      singular: "proyecto",
      path: "/proyectos",
      entryType: "project",
    },
    posts: {
      enabled: true,
      label: "Noticias",
      singular: "noticia",
      path: "/noticias",
      entryType: "post",
    },
    events: {
      enabled: true,
      label: "Eventos",
      singular: "evento",
      path: "/eventos",
      entryType: "event",
    },
    leads: {
      enabled: true,
      label: "Contacto",
      singular: "mensaje",
      path: "/contacto",
      entryType: "lead",
    },
  } satisfies Record<string, CollectionModule>,
};

export type Locale = (typeof site.locales)[number];
export type ModuleKey = keyof typeof site.modules;

export const localeLabels: Record<string, string> = {
  es: "Español",
  en: "English",
  pt: "Portugués",
};

export function localeLabel(locale: string) {
  return localeLabels[locale] ?? locale.toUpperCase();
}

export function collectionModules() {
  return (Object.entries(site.modules) as [ModuleKey, CollectionModule][])
    .filter(([, module]) => module.enabled && module.entryType !== "lead")
    .map(([key, module]) => ({ key, ...module }));
}

export function moduleBySection(section: string) {
  return collectionModules().find((module) => module.path === `/${section}`) ?? null;
}

export function moduleByType(entryType: string) {
  return collectionModules().find((module) => module.entryType === entryType) ?? null;
}
