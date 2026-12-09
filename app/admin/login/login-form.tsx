"use client";

import { useActionState, useState, useTransition } from "react";
import { signIn } from "@/app/admin/auth-actions";
import { Button, FieldShell, Input, Notice } from "@/components/admin/ui";

export function LoginForm({ remote }: { remote: boolean }) {
  const [state, action, pending] = useActionState(signIn, null);
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"password" | "code">("password");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [sending, startSending] = useTransition();

  const requestCode = () => {
    const body = new FormData();
    body.set("email", email);
    body.set("mode", "code-request");
    startSending(async () => {
      setCodeError(null);
      const result = await signIn(null, body);
      if (result && !result.ok) setCodeError(result.error);
      else setStep("code");
    });
  };

  if (step === "code") {
    return (
      <form action={action} className="space-y-4">
        <input type="hidden" name="mode" value="code-verify" />
        <input type="hidden" name="email" value={email} />
        <Notice tone="green">
          Si <strong>{email}</strong> tiene acceso, te enviamos un enlace y un código. Ábrelo en este navegador o escríbelo aquí.
        </Notice>
        <FieldShell label="Código" htmlFor="code">
          <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="123456" required />
        </FieldShell>
        {state && !state.ok ? <Notice tone="red">{state.error}</Notice> : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Verificando…" : "Entrar"}
        </Button>
        <Button type="button" variant="ghost" className="w-full" onClick={() => setStep("password")}>
          Usar contraseña
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <input type="hidden" name="mode" value="password" />
        <FieldShell label="Correo" htmlFor="email" help={remote ? "Solo cuentas invitadas por un administrador." : "Cuenta local de esta plantilla."}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </FieldShell>
        <FieldShell label="Contraseña" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </FieldShell>
        {state && !state.ok ? <Notice tone="red">{state.error}</Notice> : null}
        {codeError ? <Notice tone="red">{codeError}</Notice> : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>
      {remote ? (
        <Button type="button" variant="outline" className="w-full" disabled={sending || !email} onClick={requestCode}>
          {sending ? "Enviando…" : "Enviarme un código"}
        </Button>
      ) : null}
    </div>
  );
}
