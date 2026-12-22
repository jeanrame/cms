-- SEO del sitio solo lo edita un administrador. El texto alternativo se puede actualizar.

drop policy if exists cms_pages_insert on public.cms_pages;
create policy cms_pages_insert on public.cms_pages
for insert to authenticated
with check (case when key in ('settings', 'seo') then public.cms_is_admin() else public.cms_can_write() end);

drop policy if exists cms_pages_update on public.cms_pages;
create policy cms_pages_update on public.cms_pages
for update to authenticated
using (case when key in ('settings', 'seo') then public.cms_is_admin() else public.cms_can_write() end)
with check (case when key in ('settings', 'seo') then public.cms_is_admin() else public.cms_can_write() end);

drop policy if exists cms_media_update on public.cms_media;
create policy cms_media_update on public.cms_media
for update to authenticated
using (public.cms_can_write())
with check (public.cms_can_write());
