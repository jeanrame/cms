import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/app/admin/auth/clave/password-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Elige tu contraseña" };

export default async function ChoosePasswordPage() {
  if (!isSupabaseConfigured) redirect("/admin/login");
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/admin/login?error=enlace");

  return (
    <main className="flex min-h-dvh items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-zinc-900">Elige tu contraseña</h1>
        <p className="mt-2 mb-6 text-sm text-zinc-500">
          El enlace identificó a {data.user.email}. A partir de ahora entrarás con este correo y la contraseña que guardes aquí.
        </p>
        <PasswordForm />
      </div>
    </main>
  );
}
