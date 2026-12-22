"use client";

import { useTransition } from "react";
import { deleteLead } from "@/app/admin/content-actions";
import { Button } from "@/components/admin/ui";

export function DeleteLeadButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="danger"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`¿Eliminar el mensaje de ${name}?`)) return;
        const body = new FormData();
        body.set("id", id);
        startTransition(() => {
          void deleteLead(body);
        });
      }}
    >
      {pending ? "Eliminando…" : "Eliminar"}
    </Button>
  );
}
