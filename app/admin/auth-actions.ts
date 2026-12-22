"use server";

import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearLocalSession, setLocalSession } from "@/cms/session";
import type { Role } from "@/cms/text";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/cms/validate";

function same(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

async function origin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function signIn(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const mode = String(formData.get("mode") ?? "password");
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return { ok: false, error: "Escribe un correo válido." };

  if (!isSupabaseConfigured) {
    const expectedEmail = (process.env.CMS_DEV_EMAIL ?? "editor@localhost").trim().toLowerCase();
    const expectedPassword = process.env.CMS_DEV_PASSWORD ?? "";
    if (!expectedPassword) return { ok: false, error: "Define CMS_DEV_PASSWORD en .env.local para entrar en modo local." };
    if (!same(email, expectedEmail) || !same(password, expectedPassword)) {
      return { ok: false, error: "Correo o contraseña incorrectos." };
    }
    await setLocalSession(email);
    redirect("/admin");
  }

  const supabase = await createSupabaseServerClient();
  if (mode === "code-request") {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/admin/auth/callback` },
    });
    if (error && error.status === 429) return { ok: false, error: "Demasiados intentos. Espera unos minutos." };
    return { ok: true };
  }

  if (mode === "code-verify") {
    const code = String(formData.get("code") ?? "").replace(/\s/g, "");
    if (!/^\d{6,8}$/.test(code)) return { ok: false, error: "Código inválido." };
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) return { ok: false, error: "El código no es válido o ya expiró." };
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: "Correo o contraseña incorrectos." };
  }

  const { data } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("cms_profiles")
    .select("role, active")
    .eq("id", data.user?.id ?? "")
    .maybeSingle();
  const row = profile as { role: Role; active: boolean } | null;
  if (!row?.active) {
    await supabase.auth.signOut();
    return { ok: false, error: "Esta cuenta no tiene acceso al CMS." };
  }
  redirect("/admin");
}

export async function setPassword(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { ok: false, error: "Usa al menos 8 caracteres." };
  if (password !== confirm) return { ok: false, error: "Las dos contraseñas tienen que coincidir." };
  if (!isSupabaseConfigured) return { ok: false, error: "Supabase no está configurado." };

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, error: "El enlace venció. Pide que te lo reenvíen desde Usuarios." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const text = error.message.toLowerCase();
    if (text.includes("weak") || text.includes("length") || text.includes("at least") || text.includes("short")) {
      return { ok: false, error: "Esa contraseña es demasiado corta o débil. Prueba con otra." };
    }
    return { ok: false, error: "No se pudo guardar la contraseña. Vuelve a abrir el enlace del correo." };
  }

  const { data: profile } = await supabase
    .from("cms_profiles")
    .select("active")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!(profile as { active: boolean } | null)?.active) {
    await supabase.auth.signOut();
    return { ok: false, error: "Esta cuenta no tiene acceso al CMS." };
  }
  redirect("/admin");
}

export async function signOut() {
  if (!isSupabaseConfigured) await clearLocalSession();
  else await (await createSupabaseServerClient()).auth.signOut();
  redirect("/admin/login");
}
