"use client";

import { useActionState } from "react";
import { inviteUser, removeUser, resendInvite, updateUser } from "@/app/admin/team-actions";
import { AccessLinkButton } from "@/components/admin/access-link-button";
import { ROLE_LABELS, type Role } from "@/cms/text";
import type { StaffUser } from "@/cms/types";
import { Button, FieldShell, Input, Notice, Select } from "@/components/admin/ui";

export function UsersManager({
  users,
  pendingInvites,
  currentUserId,
  local,
}: {
  users: StaffUser[];
  pendingInvites: string[];
  currentUserId: string;
  local: boolean;
}) {
  const waiting = new Set(pendingInvites);
  const [state, action, pending] = useActionState(inviteUser, null);

  return (
    <div className="space-y-8">
      <form action={action} className="grid gap-4 rounded-lg border border-zinc-200 bg-white p-5 md:grid-cols-2">
        <FieldShell label="Nombre" htmlFor="fullName">
          <Input id="fullName" name="fullName" disabled={local} />
        </FieldShell>
        <FieldShell label="Correo" htmlFor="email">
          <Input id="email" name="email" type="email" required disabled={local} />
        </FieldShell>
        <FieldShell label="Rol" htmlFor="role" help="El lector ve el panel. El editor publica. El administrador invita y cambia ajustes.">
          <Select id="role" name="role" defaultValue="editor" disabled={local}>
            {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
              <option key={role} value={role}>{ROLE_LABELS[role]}</option>
            ))}
          </Select>
        </FieldShell>
        <div className="flex items-end">
          <Button type="submit" disabled={pending || local}>{pending ? "Enviando…" : "Invitar"}</Button>
        </div>
        {local ? (
          <div className="md:col-span-2">
            <Notice tone="amber">En modo local hay una sola cuenta. Conecta Supabase para invitar al equipo.</Notice>
          </div>
        ) : null}
        {state && !state.ok ? <div className="md:col-span-2"><Notice tone="red">{state.error}</Notice></div> : null}
        {state?.ok ? (
          <div className="md:col-span-2">
            <Notice tone="green">Invitación enviada. Al abrir el enlace, esa persona elige su contraseña.</Notice>
          </div>
        ) : null}
      </form>

      {users.length ? (
        <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white">
          {users.map((user) => {
            const self = user.id === currentUserId;
            const title = user.fullName || user.email;
            return (
              <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    {title}
                    {self ? " (tú)" : ""}
                  </p>
                  <p className="text-xs text-zinc-500">{user.email}</p>
                  {waiting.has(user.email.toLowerCase()) ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-amber-700">Invitación pendiente</span>
                      <form action={resendInvite}>
                        <input type="hidden" name="email" value={user.email} />
                        <Button type="submit" variant="outline" size="sm">Reenviar</Button>
                      </form>
                      <AccessLinkButton email={user.email} />
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <form action={updateUser} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={user.id} />
                    <Select name="role" defaultValue={user.role} aria-label={`Rol de ${user.email}`} className="w-40" disabled={self}>
                      {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
                        <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                      ))}
                    </Select>
                    <label className="flex items-center gap-2 text-sm text-zinc-700">
                      <input
                        type="checkbox"
                        name="active"
                        value="1"
                        defaultChecked={user.active}
                        disabled={self}
                        className="size-4 accent-zinc-900"
                      />
                      Activo
                    </label>
                    {self ? null : <Button type="submit" variant="outline" size="sm">Guardar</Button>}
                  </form>
                  {self ? null : (
                    <form
                      action={removeUser}
                      onSubmit={(event) => {
                        const confirmed = window.confirm(
                          `¿Eliminar a ${title}? Deja de poder entrar al CMS, aunque ya tenga contraseña.`,
                        );
                        if (!confirmed) event.preventDefault();
                      }}
                    >
                      <input type="hidden" name="id" value={user.id} />
                      <Button type="submit" variant="danger" size="sm">Eliminar</Button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
