import { collectionModules, site } from "@/cms/config";

export type SiteSection = {
  key: string;
  label: string;
  href: string;
};

/** Secciones públicas que el panel puede apagar. Salen de los módulos activos en config. */
export function siteSections(): SiteSection[] {
  const sections = collectionModules().map((module) => ({
    key: module.key,
    label: module.label,
    href: module.path,
  }));
  if (site.modules.leads.enabled) {
    sections.push({
      key: "leads",
      label: site.modules.leads.label,
      href: site.modules.leads.path,
    });
  }
  return sections;
}

export function sectionsFrom(data: Record<string, unknown> | undefined) {
  const next: Record<string, boolean> = {};
  for (const section of siteSections()) {
    const value = data?.[section.key];
    next[section.key] = typeof value === "boolean" ? value : true;
  }
  return next;
}

export function sectionIsOn(sections: Record<string, boolean>, key: string) {
  return sections[key] !== false;
}
