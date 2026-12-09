"use client";

import { deleteDocument } from "@/app/admin/content-actions";
import { Button } from "@/components/admin/ui";

export function DeleteButton({ resource, id }: { resource: string; id: string }) {
  return (
    <form
      action={deleteDocument}
      onSubmit={(event) => {
        if (!window.confirm("¿Eliminar este registro?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="resource" value={resource} />
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="danger" size="sm">
        Eliminar
      </Button>
    </form>
  );
}
