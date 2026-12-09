"use client";

import { useState, useTransition } from "react";
import { uploadMedia } from "@/app/admin/content-actions";
import { FieldShell, Notice } from "@/components/admin/ui";
import type { MediaValue } from "@/cms/text";

export function MediaField({
  name,
  label,
  help,
  initial,
  disabled,
}: {
  name: string;
  label: string;
  help?: string;
  initial: MediaValue | null;
  disabled?: boolean;
}) {
  const [asset, setAsset] = useState<MediaValue | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <FieldShell label={label} help={help}>
      <input type="hidden" name={`${name}__id`} value={asset?.id ?? ""} />
      <input type="hidden" name={`${name}__url`} value={asset?.url ?? ""} />
      <input type="hidden" name={`${name}__alt`} value={asset?.alt ?? ""} />
      {asset?.url ? (
        <img src={asset.url} alt={asset.alt || label} className="mb-3 h-40 w-full rounded-md object-cover" />
      ) : null}
      <input
        type="file"
        aria-label={label}
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={disabled || pending}
        className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-900 file:px-3 file:py-2 file:text-sm file:text-white"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const body = new FormData();
          body.set("file", file);
          body.set("alt", asset?.alt || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
          startTransition(async () => {
            setError(null);
            const result = await uploadMedia(body);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            setAsset({ id: result.id, url: result.url, alt: result.alt });
          });
        }}
      />
      {pending ? <p className="text-xs text-zinc-500">Subiendo…</p> : null}
      {error ? <Notice tone="red">{error}</Notice> : null}
    </FieldShell>
  );
}
