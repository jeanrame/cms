"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/cms/session";
import { store } from "@/cms/store";
import type { Role } from "@/cms/text";
import type { ActionResult } from "@/cms/validate";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasServiceRole } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ROLES = new Set<Role>(["viewer", "editor", "admin"]);

async function origin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function inviteUser(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requireSession();
  if (session.role !== "admin") return { ok: false, error: "Solo un administrador puede invitar." };
  if (session.mode === "local") {
    return { ok: false, error: "En modo local hay una sola cuenta. Conecta Supabase para invitar al equipo." };
  }
  if (!hasServiceRole()) return { ok: false, error: "Falta SUPABASE_SERVICE_ROLE_KEY en el servidor para enviar invitaciones." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("fullName") ?? "").trim().slice(0, 160);
  const role = String(formData.get("role") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Escribe un correo válido." };
  if (!ROLES.has(role as Role)) return { ok: false, error: "Elige un rol." };

  const admin = createSupabaseAdminClient();
  const { data: existing } = await admin.from("cms_profiles").select("id").eq("email", email).maybeSingle();
  let userId = (existing as { id: string } | null)?.id ?? null;
  if (!userId) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      redirectTo: `${await origin()}/admin/auth/callback`,
    });
    if (error || !data.user) return { ok: false, error: error?.message ?? "No se pudo enviar la invitación." };
    userId = data.user.id;
  }

  const { error } = await admin.from("cms_profiles").upsert({
    id: userId,
    email,
    full_name: fullName,
    role,
    active: true,
  });
  if (error) return { ok: false, error: "La cuenta se creó, pero no se pudo asignar el rol." };
  await store().audit({ actorId: session.userId, action: "invite", resource: "users", recordId: userId });
  revalidatePath("/admin/usuarios");
  return { ok: true };
}

export async function updateUser(formData: FormData) {
  const session = await requireSession();
  if (session.role !== "admin" || session.mode !== "remote") redirect("/admin/usuarios");
  const userId = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");
  const active = formData.get("active") === "1";
  if (!ROLES.has(role as Role)) redirect("/admin/usuarios");
  if (userId === session.userId && (role !== "admin" || !active)) redirect("/admin/usuarios");
  const supabase = await createSupabaseServerClient();
  await supabase.from("cms_profiles").update({ role, active }).eq("id", userId);
  await store().audit({ actorId: session.userId, action: "update-user", resource: "users", recordId: userId });
  redirect("/admin/usuarios");
}
