"use client";

import { useActionState, type ReactNode } from "react";
import { saveDocument } from "@/app/admin/content-actions";
import { site, localeLabel } from "@/cms/config";
import type { Field, Resource } from "@/cms/resources";
import { datetimeLocal } from "@/cms/validate";
import { mediaValue, STATUS_LABELS, text, type Status } from "@/cms/text";
import type { Entry } from "@/cms/types";
import { DeleteButton } from "@/components/admin/delete-button";
import { MediaField } from "@/components/admin/media-field";
import { Button, ButtonLink, FieldShell, Input, Notice, Select, Textarea } from "@/components/admin/ui";

function limit(field: Field) {
  return field.type !== "number" && "max" in field && field.max ? field.max : undefined;
}

export function EditorForm({
  resource,
  canEdit,
  entry,
  pageData,
}: {
  resource: Resource;
  canEdit: boolean;
  entry?: Entry | null;
  pageData?: Record<string, unknown>;
}) {
  const [state, action, pending] = useActionState(saveDocument, null);
  const data = entry?.data ?? pageData ?? {};
  const publicHref =
    entry?.status === "published" && resource.publicBase
      ? `${resource.publicBase}/${entry.slug}`
      : resource.pageKey === "home"
        ? "/"
        : null;
  const mainFields = resource.fields.filter((field) => field.section !== "seo");
  const seoFields = resource.fields.filter((field) => field.section === "seo");

  function renderField(field: Field): ReactNode {
    const wide = field.wide ? "md:col-span-2" : undefined;
    if (field.type === "media") {
      return (
        <div key={field.name} className={wide}>
          <MediaField
            name={field.name}
            label={field.label}
            help={field.help}
            initial={mediaValue(data[field.name])}
            disabled={!canEdit}
            kind={field.kind}
          />
        </div>
      );
    }
    if ("i18n" in field && field.i18n && (field.type === "text" || field.type === "textarea")) {
      return site.locales.map((locale) => {
        const value = text(data[field.name], locale);
        const label = site.locales.length > 1 ? `${field.label} · ${localeLabel(locale)}` : field.label;
        const required = field.required && locale === site.locale;
        return (
          <FieldShell key={`${field.name}-${locale}`} label={label} htmlFor={`${field.name}__${locale}`} help={field.help} className={wide}>
            {field.type === "textarea" ? (
              <Textarea id={`${field.name}__${locale}`} name={`${field.name}__${locale}`} rows={field.rows ?? 4} defaultValue={value} maxLength={limit(field)} required={required} disabled={!canEdit} />
            ) : (
              <Input id={`${field.name}__${locale}`} name={`${field.name}__${locale}`} defaultValue={value} maxLength={limit(field)} required={required} disabled={!canEdit} />
            )}
          </FieldShell>
        );
      });
    }
    if (field.type === "textarea") {
      const current = data[field.name];
      return (
        <FieldShell key={field.name} label={field.label} htmlFor={field.name} help={field.help} className={wide}>
          <Textarea id={field.name} name={field.name} rows={field.rows ?? 4} defaultValue={typeof current === "string" ? current : ""} maxLength={limit(field)} required={field.required} disabled={!canEdit} />
        </FieldShell>
      );
    }
    if (field.type === "boolean") {
      const checked = data[field.name] === true || (field.defaultOn === true && data[field.name] !== false);
      return (
        <label key={field.name} className={`flex items-center gap-2 text-sm text-zinc-800 ${wide ?? ""}`}>
          <input type="checkbox" name={field.name} value="1" defaultChecked={checked} disabled={!canEdit} className="size-4 accent-zinc-900" />
          <span>
            {field.label}
            {field.help ? <span className="mt-0.5 block text-xs text-zinc-500">{field.help}</span> : null}
          </span>
        </label>
      );
    }
    if (field.type === "status" || field.type === "select") {
      const options = field.type === "status" ? Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })) : field.options;
      const current = field.type === "status" ? (entry?.status ?? "draft") : String(data[field.name] ?? "");
      return (
        <FieldShell key={field.name} label={field.label} htmlFor={field.name} help={field.help} className={wide}>
          <Select id={field.name} name={field.name} defaultValue={current} disabled={!canEdit}>
            {field.type === "select" && !field.required ? <option value="">—</option> : null}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FieldShell>
      );
    }
    const stored = data[field.name];
    const value =
      field.name === "slug"
        ? (entry?.slug ?? "")
        : field.type === "datetime"
          ? datetimeLocal(stored)
          : typeof stored === "string" || typeof stored === "number"
            ? String(stored)
            : "";
    return (
      <FieldShell key={field.name} label={field.label} htmlFor={field.name} help={field.help} className={wide}>
        <Input
          id={field.name}
          name={field.name}
          type={field.type === "number" ? "number" : field.type === "datetime" ? "datetime-local" : field.type === "email" ? "email" : field.type === "url" ? "url" : "text"}
          defaultValue={value === null || value === undefined ? "" : String(value)}
          maxLength={limit(field)}
          required={field.required && field.type !== "slug"}
          min={field.type === "number" ? field.min : undefined}
          max={field.type === "number" ? field.max : undefined}
          disabled={!canEdit}
        />
      </FieldShell>
    );
  }

  return (
    <form action={action} className="grid gap-4 rounded-lg border border-zinc-200 bg-white p-5 md:grid-cols-2">
      <input type="hidden" name="resource" value={resource.key} />
      {entry ? <input type="hidden" name="id" value={entry.id} /> : null}
      {mainFields.map(renderField)}
      {seoFields.length ? (
        <section aria-labelledby={`${resource.key}-seo`} className="rounded-md border border-zinc-200 bg-zinc-50 p-4 md:col-span-2">
          <h2 id={`${resource.key}-seo`} className="text-sm font-semibold text-zinc-900">SEO</h2>
          <p className="mt-1 mb-4 text-sm text-zinc-500">Estos textos los ven los buscadores. Si los dejas vacíos, el sitio usa el título y el resumen.</p>
          <div className="grid gap-4 md:grid-cols-2">{seoFields.map(renderField)}</div>
        </section>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 md:col-span-2">
        {canEdit ? (
          <Button type="submit" disabled={pending}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </Button>
        ) : (
          <Notice>Tu rol puede ver este contenido, no editarlo.</Notice>
        )}
        {publicHref ? (
          <ButtonLink href={publicHref} variant="outline" target="_blank" rel="noopener noreferrer">
            Ver en el sitio
          </ButtonLink>
        ) : null}
        {canEdit && entry ? <DeleteButton resource={resource.key} id={entry.id} /> : null}
      </div>
      {state && !state.ok ? (
        <div className="md:col-span-2">
          <Notice tone="red">{state.error}</Notice>
        </div>
      ) : null}
      {entry ? <p className="text-xs text-zinc-400 md:col-span-2">Estado actual: {STATUS_LABELS[entry.status as Status]}</p> : null}
    </form>
  );
}
