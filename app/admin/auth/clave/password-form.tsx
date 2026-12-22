"use client";

import { useActionState } from "react";
import { setPassword } from "@/app/admin/auth-actions";
import { Button, FieldShell, Input, Notice } from "@/components/admin/ui";

export function PasswordForm() {
  const [state, action, pending] = useActionState(setPassword, null);

  return (
    <form action={action} className="space-y-4">
      <FieldShell label="Contraseña" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </FieldShell>
      <FieldShell label="Repite la contraseña" htmlFor="confirm">
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      </FieldShell>
      {state && !state.ok ? <Notice tone="red">{state.error}</Notice> : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Guardando…" : "Guardar y entrar"}
      </Button>
    </form>
  );
}
