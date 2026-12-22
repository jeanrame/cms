-- La clave de servicio omite RLS, pero igual necesita permiso sobre las tablas.
-- Sin esto, invitar crea la cuenta y no puede asignar el rol.

grant select, insert, update, delete on table
  public.cms_profiles,
  public.cms_media,
  public.cms_entries,
  public.cms_pages,
  public.cms_leads,
  public.cms_audit
to service_role;

-- El equipo puede borrar mensajes de contacto desde el panel.
drop policy if exists cms_leads_delete on public.cms_leads;
create policy cms_leads_delete on public.cms_leads
for delete to authenticated
using (public.cms_can_write());
