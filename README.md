# Plantilla de CMS

Panel para editar el contenido de un sitio y publicarlo sin tocar código. Está pensada para copiarse en cada página nueva: el panel, los roles, los medios y los mensajes se quedan; lo que cambia es el nombre del sitio, los módulos y las páginas públicas.

Toma la estructura del CMS de IHO (recursos declarados en un solo lugar, roles, invitación, mensajes, medios y auditoría) y la deja usable en un sitio de una sola marca. No incluye países, catálogo ni marcas: si un sitio los necesita, se agregan como un recurso más.

## Qué incluye

- Panel en `/admin` con lector, editor y administrador.
- Inicio, con imagen y video de portada, y ajustes del sitio.
- Interruptores para mostrar u ocultar cada sección pública. Salen de los módulos activos en `cms/config.ts`.
- Módulos opcionales: proyectos, noticias, eventos y formulario de contacto.
- Biblioteca de imágenes.
- Mensajes con estado, eliminación y descarga CSV.
- Invitaciones por correo cuando hay Supabase. Al abrir el enlace, la persona elige su contraseña. Si el correo no llega, se puede reenviar o copiar el enlace.
- Modo local para probar antes de tener base de datos.

## Probar en este equipo

```bash
npm install
cp .env.example .env.local
npm run dev
```

Entra en http://localhost:3000/admin con el correo y la contraseña de `CMS_DEV_EMAIL` y `CMS_DEV_PASSWORD`. El sitio público está en http://localhost:3000.

Ese modo guarda en `data/cms.json` y en `public/uploads`. No lo uses en un sitio publicado.

## Conectar Supabase

1. Crea un proyecto en Supabase.
2. En el SQL Editor, ejecuta en orden `supabase/migrations/0001_cms.sql`, `0002_seo_media.sql` y `0003_service_role_and_lead_delete.sql`.
3. En Authentication, desactiva el registro público. Crea el primer usuario a mano: esa cuenta queda como administrador. Las siguientes entran como lectores hasta que un administrador les cambie el rol.
4. En Authentication → URL Configuration, agrega la URL del sitio, `https://tu-dominio/admin/auth/callback` y `https://tu-dominio/admin/auth/confirm`. El enlace del correo abre la primera; el enlace copiado desde Usuarios abre la segunda. Las dos llevan a elegir contraseña.
5. Llena en el hosting:

```
NEXT_PUBLIC_SITE_URL=https://tu-dominio
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

`SUPABASE_SERVICE_ROLE_KEY` solo vive en el servidor. Hace falta para invitar editores. Sin ella, el resto del panel funciona.

Con esas variables el CMS deja el modo local y lee la base.

## Adaptar la plantilla a otro sitio

1. Copia este repositorio.
2. Cambia nombre, idiomas y módulos en `cms/config.ts`.
3. Si el contenido no cabe en proyectos, noticias o eventos, agrega un módulo ahí y, si hace falta, campos en `cms/resources.ts`.
4. Ajusta el color `--accent` en `app/globals.css` y el diseño de `app/(site)` y `components/site`.
5. El panel no se reescribe.

Un módulo nuevo con `entryType` propio no necesita migración: se guarda en `cms_entries`. La ruta pública la resuelve `app/(site)/[section]` a partir de `path`.

Para capturar otro idioma, suma el código en `site.locales` (por ejemplo `"en"`). Los textos marcados como traducibles piden ese idioma en el formulario y siguen en el mismo campo.

## Roles

| Rol | Puede |
| --- | --- |
| Lector | Ver el panel |
| Editor | Crear y publicar contenido, atender mensajes, subir archivos |
| Administrador | Lo anterior, más ajustes del sitio y usuarios |

## Dónde está cada cosa

| Archivo | Para qué |
| --- | --- |
| `cms/config.ts` | Nombre, idiomas y módulos |
| `cms/resources.ts` | Campos y columnas del panel |
| `app/(site)` | Páginas públicas |
| `app/admin` | Panel |
| `supabase/migrations/` | Tablas, SEO, permisos de la clave de servicio y borrado de mensajes |
