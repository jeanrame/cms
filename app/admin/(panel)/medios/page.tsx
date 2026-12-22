import type { Metadata } from "next";
import { LibraryUpload, MediaAltForm } from "@/components/admin/library-upload";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { requireSession } from "@/cms/session";
import { store } from "@/cms/store";
import { canWrite, formatWhen } from "@/cms/text";

export const metadata: Metadata = { title: "Medios" };

export default async function MediaPage() {
  const session = await requireSession();
  const media = await store().listMedia();

  return (
    <>
      <PageHeader title="Medios" description="Cada imagen lleva un texto alternativo. Sirve para quien no ve la imagen y para los buscadores. JPG, PNG, WebP o GIF, hasta 8 MB. Los videos de inicio se suben desde Inicio." />
      {canWrite(session.role) ? <LibraryUpload /> : null}
      {!media.length ? (
        <EmptyState>La biblioteca está vacía.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {media.map((asset) => (
            <li key={asset.id} className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
              {asset.mime.startsWith("video/") ? (
                <video src={asset.url} muted playsInline controls className="h-40 w-full bg-black object-cover" />
              ) : (
                <img src={asset.url} alt={asset.alt || "Archivo"} className="h-40 w-full object-cover" />
              )}
              <div className="px-3 py-3">
                <p className="text-xs text-zinc-500">{formatWhen(asset.createdAt)}</p>
                {canWrite(session.role) ? <MediaAltForm id={asset.id} alt={asset.alt} /> : <p className="mt-2 text-sm text-zinc-800">{asset.alt || "Sin texto alternativo"}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
