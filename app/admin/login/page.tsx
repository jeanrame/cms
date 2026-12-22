import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/app/admin/login/login-form";
import { site } from "@/cms/config";
import { getSession } from "@/cms/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getSession()) redirect("/admin");
  const { error } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">{site.name}</p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900">CMS</h1>
        <p className="mt-1 mb-6 text-sm text-zinc-500">
          {isSupabaseConfigured ? "Entra con tu cuenta del equipo." : "Modo local, antes de conectar Supabase."}
        </p>
        {error === "enlace" ? (
          <p className="mb-4 text-sm text-red-600">El enlace venció o no es válido. Pide que te lo reenvíen desde Usuarios.</p>
        ) : null}
        <LoginForm remote={isSupabaseConfigured} />
      </div>
    </main>
  );
}
