"use client";

import { useTransition } from "react";
import { deleteDocument } from "@/app/admin/content-actions";
import { Button } from "@/components/admin/ui";

export function DeleteButton({ resource, id }: { resource: string; id: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="danger"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("¿Eliminar este registro?")) return;
        const body = new FormData();
        body.set("resource", resource);
        body.set("id", id);
        startTransition(() => {
          void deleteDocument(body);
        });
      }}
    >
      {pending ? "Eliminando…" : "Eliminar"}
    </Button>
  );
}
