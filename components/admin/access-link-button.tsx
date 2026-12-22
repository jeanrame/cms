"use client";

import { useState } from "react";
import { staffAccessLink } from "@/app/admin/team-actions";
import { Button } from "@/components/admin/ui";

export function AccessLinkButton({ email }: { email: string }) {
  const [pending, setPending] = useState(false);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    setPending(true);
    setCopied(false);
    setError("");
    const result = await staffAccessLink(email);
    setPending(false);
    if ("error" in result) {
      setLink("");
      setError(result.error);
      return;
    }
    setLink(result.link);
    try {
      await navigator.clipboard.writeText(result.link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button type="button" variant="outline" size="sm" onClick={create} disabled={pending}>
        {pending ? "Creando…" : "Copiar enlace"}
      </Button>
      {copied ? <span className="text-xs text-zinc-500">Enlace copiado. Mándalo solo a esa persona; caduca pronto.</span> : null}
      {link && !copied ? (
        <input
          readOnly
          value={link}
          aria-label="Enlace de acceso"
          className="w-full rounded-md border border-zinc-300 px-2 py-1 text-xs"
          onFocus={(event) => event.currentTarget.select()}
        />
      ) : null}
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </div>
  );
}
