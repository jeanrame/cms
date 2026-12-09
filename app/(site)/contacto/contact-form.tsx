"use client";

import { useActionState } from "react";
import { createLead } from "@/app/admin/content-actions";

const field = "w-full border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm outline-none focus:border-[var(--foreground)]";

export function ContactForm() {
  const [state, action, pending] = useActionState(createLead, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm">
        Nombre
        <input name="name" required className={`${field} mt-1`} />
      </label>
      <label className="block text-sm">
        Correo
        <input name="email" type="email" required className={`${field} mt-1`} />
      </label>
      <label className="block text-sm">
        Teléfono
        <input name="phone" className={`${field} mt-1`} />
      </label>
      <label className="block text-sm">
        Mensaje
        <textarea name="message" required rows={6} className={`${field} mt-1`} />
      </label>
      <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {state && !state.ok ? <p className="text-sm text-red-700">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="bg-[var(--accent)] px-5 py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}
