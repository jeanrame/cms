"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadMedia } from "@/app/admin/content-actions";
import { Notice } from "@/components/admin/ui";

export function LibraryUpload() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="mb-6">
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={pending}
        aria-label="Subir archivo"
        className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-900 file:px-3 file:py-2 file:text-sm file:text-white"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const body = new FormData();
          body.set("file", file);
          body.set("alt", file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
          startTransition(async () => {
            setError(null);
            const result = await uploadMedia(body);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            event.target.value = "";
            router.refresh();
          });
        }}
      />
      {pending ? <p className="mt-2 text-xs text-zinc-500">Subiendo…</p> : null}
      {error ? <div className="mt-3"><Notice tone="red">{error}</Notice></div> : null}
    </div>
  );
}
