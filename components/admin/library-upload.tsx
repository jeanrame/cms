"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveMediaAlt, uploadMedia } from "@/app/admin/content-actions";
import { Button, FieldShell, Input, Notice } from "@/components/admin/ui";

function filenameAlt(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
}

export function LibraryUpload() {
  const router = useRouter();
  const [alt, setAlt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <div className="mb-6 rounded-lg border border-zinc-200 bg-white p-4">
      <FieldShell label="Texto alternativo" htmlFor="library-alt" help="Describe la imagen antes de elegir el archivo. Si lo dejas vacío, se usa el nombre del archivo.">
        <Input id="library-alt" value={alt} maxLength={180} placeholder="Qué se ve en la imagen" onChange={(event) => setAlt(event.target.value)} />
      </FieldShell>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={pending}
        aria-label="Elegir imagen"
        className="mt-3 block w-full text-sm text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-900 file:px-3 file:py-2 file:text-sm file:text-white"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const body = new FormData();
          body.set("file", file);
          body.set("alt", alt.trim() || filenameAlt(file.name));
          startTransition(async () => {
            setError(null);
            setDone(false);
            const result = await uploadMedia(body);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            event.target.value = "";
            setAlt("");
            setDone(true);
            router.refresh();
          });
        }}
      />
      {pending ? <p className="mt-2 text-xs text-zinc-500">Subiendo…</p> : null}
      {done ? <div className="mt-3"><Notice tone="green">Listo. La imagen se subió.</Notice></div> : null}
      {error ? <div className="mt-3"><Notice tone="red">{error}</Notice></div> : null}
    </div>
  );
}

export function MediaAltForm({ id, alt }: { id: string; alt: string }) {
  const [state, action, pending] = useActionState(saveMediaAlt, null);

  return (
    <form action={action} className="mt-2 space-y-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor={`alt-${id}`} className="block text-xs font-medium text-zinc-700">
        Texto alternativo
      </label>
      <Input id={`alt-${id}`} name="alt" defaultValue={alt} maxLength={180} disabled={pending} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Guardando…" : "Guardar texto"}
      </Button>
      {state?.ok ? <Notice tone="green">Listo. El texto alternativo se guardó.</Notice> : null}
      {state && !state.ok ? <Notice tone="red">{state.error}</Notice> : null}
    </form>
  );
}
