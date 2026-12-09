# Cómo implementar un sitio con esta plantilla

Esta carpeta es la base. Al crear otra página web, parte de aquí. No copies el CMS de IHO, Basque Wood ni otro proyecto: esos sitios ya quedaron resumidos en este panel.

## Qué se edita

- `cms/config.ts`: nombre, `locales`, módulos (`enabled`, `label`, `singular`, `path`, `entryType`).
- `cms/resources.ts`: solo si un módulo necesita campos que el caso general no trae.
- `app/globals.css`: `--accent` y el fondo.
- `app/(site)` y `components/site`: la cara pública. El panel en `app/admin` se mantiene.

## Cómo agregar un tipo de contenido

1. En `cms/config.ts`, dentro de `modules`, agrega una entrada con `entryType` nuevo y `path` que no sea `/contacto`.
2. Si ese `entryType` no es `project`, `post` ni `event`, `cms/resources.ts` ya arma un formulario con título, slug, estado, resumen, texto, portada y orden. Añade campos extra en `builtInResources` solo cuando hagan falta.
3. No crees una tabla. `entryType` se guarda en `cms_entries`.
4. La lista y la ficha públicas salen de `app/(site)/[section]`. Cambia el diseño ahí si este sitio se ve distinto; no dupliques la ruta.

`path` tiene que coincidir con lo que quieres en el navegador (`/archivo` produce `/archivo` y `/archivo/mi-slug`).

## Idiomas

`site.locales` con un solo código muestra un campo por texto. Agregar `"en"` pide la traducción en el panel y la guarda en el mismo JSON (`{ "es": "...", "en": "..." }`). El sitio público usa `site.locale`. Un selector de idioma se construye en las páginas públicas leyendo `text(valor, locale)`.

## Datos

Sin variables de Supabase el panel usa `data/cms.json` y la contraseña de `.env.local`. Con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` usa la base. La migración es `supabase/migrations/0001_cms.sql`. No la partas por sitio: un recurso nuevo no la necesita.

## Roles

Lector ve. Editor publica, sube archivos y atiende mensajes. Administrador además cambia ajustes e invita. La primera cuenta creada en Supabase queda como administrador.

## Qué no hacer

- No metas lógica de un cliente (países, marcas, catálogos de otro sitio) en el núcleo.
- No hardcodees el nombre del sitio en las páginas: lee `publicSiteName()` y `readSettings()`.
- No escribas HTML que venga del formulario. El texto público se parte en párrafos.
- No dejes `CMS_DEV_PASSWORD` en un despliegue.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
