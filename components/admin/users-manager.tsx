"use client";

import { useActionState } from "react";
import { inviteUser, updateUser } from "@/app/admin/team-actions";
import { ROLE_LABELS, type Role } from "@/cms/text";
import type { StaffUser } from "@/cms/types";
import { Button, FieldShell, Input, Notice, Select } from "@/components/admin/ui";

export function UsersManager({ users, local }: { users: StaffUser[]; local: boolean }) {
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
        {state?.ok ? <div className="md:col-span-2"><Notice tone="green">Invitación lista. Si el correo ya tenía cuenta, se actualizó su rol.</Notice></div> : null}
      </form>

      {users.length ? (
        <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white">
          {users.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-zinc-900">{user.fullName || user.email}</p>
                <p className="text-xs text-zinc-500">{user.email}</p>
              </div>
              <form action={updateUser} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={user.id} />
                <Select name="role" defaultValue={user.role} aria-label={`Rol de ${user.email}`} className="w-40">
                  {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
                    <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                  ))}
                </Select>
                <label className="flex items-center gap-2 text-sm text-zinc-700">
                  <input type="checkbox" name="active" value="1" defaultChecked={user.active} className="size-4 accent-zinc-900" />
                  Activo
                </label>
                <Button type="submit" variant="outline" size="sm">Guardar</Button>
              </form>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
