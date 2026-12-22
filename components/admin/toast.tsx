"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/admin/ui";
import { Notice } from "@/components/admin/ui";

const COPY: Record<string, string> = {
  guardado: "Listo. Los cambios se guardaron.",
  eliminado: "Listo. Se eliminó.",
  mensaje: "Listo. El mensaje se actualizó.",
  usuario: "Listo. El usuario se actualizó.",
  invitado: "Invitación enviada. Al abrir el enlace, esa persona elige su contraseña.",
  quitado: "Acceso quitado. Esa persona ya no puede entrar al CMS.",
};

export function AdminToast() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const aviso = params.get("aviso");
  const error = params.get("error")?.slice(0, 240) ?? "";
  const message = error || (aviso ? (COPY[aviso] ?? "Listo. Los cambios se guardaron.") : "");

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => clear(), 8000);
    return () => window.clearTimeout(timer);
    function clear() {
      const next = new URLSearchParams(params.toString());
      next.delete("aviso");
      next.delete("error");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }, [message, params, pathname, router]);

  if (!message) return null;

  function dismiss() {
    const next = new URLSearchParams(params.toString());
    next.delete("aviso");
    next.delete("error");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div className="pointer-events-none fixed top-4 right-4 z-50 w-[min(100%-2rem,24rem)]">
      <div className="pointer-events-auto flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Notice tone={error ? "red" : "green"}>{message}</Notice>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={dismiss} aria-label="Cerrar aviso">
          Cerrar
        </Button>
      </div>
    </div>
  );
}
