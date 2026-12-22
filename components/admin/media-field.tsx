"use client";

import { useState, useTransition } from "react";
import { registerUploadedMedia, uploadMedia } from "@/app/admin/content-actions";
import { FieldShell, Input, Notice } from "@/components/admin/ui";
import type { MediaValue } from "@/cms/text";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { isSupabaseConfigured, SUPABASE_URL } from "@/lib/supabase/env";

function filenameAlt(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
}

const VIDEO_EXTENSION: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

const VIDEO_MAX_BYTES = 20 * 1024 * 1024;

export function MediaField({
  name,
  label,
  help,
  initial,
  disabled,
  kind = "image",
}: {
  name: string;
  label: string;
  help?: string;
  initial: MediaValue | null;
  disabled?: boolean;
  kind?: "image" | "video";
}) {
  const [asset, setAsset] = useState<MediaValue | null>(initial);
  const [alt, setAlt] = useState(initial?.alt ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const altId = `${name}__alt`;

  function storeFile(file: File) {
    const nextAlt = kind === "video" ? label : alt.trim() || filenameAlt(file.name);
    const body = new FormData();
    body.set("file", file);
    body.set("alt", nextAlt);
    startTransition(async () => {
      setError(null);
      const result = await uploadMedia(body);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setAlt(kind === "video" ? "" : nextAlt);
      setAsset({ id: result.id, url: result.url, alt: kind === "video" ? "" : nextAlt });
    });
  }

  function storeVideo(file: File) {
    if (!(file.type in VIDEO_EXTENSION)) {
      setError("Usa MP4 o WebM.");
      return;
    }
    if (file.size > VIDEO_MAX_BYTES) {
      setError("El video pesa más de 20 MB.");
      return;
    }
    if (!isSupabaseConfigured) {
      storeFile(file);
      return;
    }
    const id = crypto.randomUUID();
    const extension = VIDEO_EXTENSION[file.type];
    const storagePath = `${id}/${id}${extension}`;
    startTransition(async () => {
      setError(null);
      const supabase = createSupabaseBrowserClient();
      const { error: uploadError } = await supabase.storage.from("cms-media").upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) {
        setError("No se pudo subir el video.");
        return;
      }
      const result = await registerUploadedMedia({ id, mime: file.type, alt: label });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setAsset({
        id: result.id,
        url: result.url || `${SUPABASE_URL}/storage/v1/object/public/cms-media/${storagePath}`,
        alt: "",
      });
    });
  }

  return (
    <FieldShell label={label} help={help}>
      <input type="hidden" name={`${name}__id`} value={asset?.id ?? ""} />
      <input type="hidden" name={`${name}__url`} value={asset?.url ?? ""} />
      <input type="hidden" name={`${name}__alt`} value={kind === "video" ? "" : alt} />
      {kind === "video" && asset?.url ? (
        <video src={asset.url} muted playsInline controls className="mb-3 aspect-video w-full rounded-md bg-black object-cover" />
      ) : null}
      {kind === "image" && asset?.url ? (
        <img src={asset.url} alt={alt || label} className="mb-3 h-40 w-full rounded-md object-cover" />
      ) : null}
      <input
        type="file"
        aria-label={`Subir ${label.toLowerCase()}`}
        accept={kind === "video" ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp,image/gif"}
        disabled={disabled || pending}
        className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-900 file:px-3 file:py-2 file:text-sm file:text-white"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (kind === "video") storeVideo(file);
          else storeFile(file);
        }}
      />
      {kind === "video" && asset?.url ? (
        <button
          type="button"
          className="mt-3 text-sm text-zinc-600 underline-offset-2 hover:underline"
          disabled={disabled || pending}
          onClick={() => setAsset(null)}
        >
          Quitar video
        </button>
      ) : null}
      {kind === "image" ? (
        <div className="mt-3">
          <label htmlFor={altId} className="mb-1.5 block text-sm font-medium text-zinc-800">
            Texto alternativo
          </label>
          <Input
            id={altId}
            value={alt}
            maxLength={180}
            disabled={disabled}
            placeholder="Qué se ve en la imagen"
            onChange={(event) => {
              const value = event.target.value;
              setAlt(value);
              setAsset((current) => (current ? { ...current, alt: value } : current));
            }}
          />
          <p className="mt-1.5 text-xs text-zinc-500">
            Describe la imagen para quien no la ve y para los buscadores. Puedes escribirlo antes de subir el archivo.
          </p>
        </div>
      ) : null}
      {pending ? <p className="mt-2 text-xs text-zinc-500">Subiendo…</p> : null}
      {error ? <Notice tone="red">{error}</Notice> : null}
    </FieldShell>
  );
}
