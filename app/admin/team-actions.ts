"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/cms/session";
import { store } from "@/cms/store";
import type { Role } from "@/cms/text";
import type { ActionResult } from "@/cms/validate";
import { createStaffAccessLink, revokeStaffAuth, sendStaffInvite } from "@/lib/cms/invite";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasServiceRole } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ROLES = new Set<Role>(["viewer", "editor", "admin"]);

async function keepOneAdmin(userId: string, nextIsAdmin: boolean) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("cms_profiles").select("id, role, active");
  const people = (data ?? []) as { id: string; role: Role; active: boolean }[];
  const others = people.some((person) => person.id !== userId && person.role === "admin" && person.active);
  if (!others && !nextIsAdmin) {
    redirect(`/admin/usuarios?error=${encodeURIComponent("Tiene que quedar al menos un administrador activo.")}`);
  }
}

export async function inviteUser(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requireSession();
  if (session.role !== "admin") return { ok: false, error: "Solo un administrador puede invitar." };
  if (session.mode === "local") {
    return { ok: false, error: "En modo local hay una sola cuenta. Conecta Supabase para invitar al equipo." };
  }
  if (!hasServiceRole()) return { ok: false, error: "Falta la clave de servicio en el servidor para enviar invitaciones." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("fullName") ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  const role = String(formData.get("role") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Escribe un correo válido." };
  if (!ROLES.has(role as Role)) return { ok: false, error: "Elige un rol." };

  const admin = createSupabaseAdminClient();
  const { data: existing } = await admin.from("cms_profiles").select("id").eq("email", email).maybeSingle();
  if (existing) return { ok: false, error: "Ese correo ya tiene acceso. Usa Reenviar o Copiar enlace." };

  let userId = "";
  try {
    userId = await sendStaffInvite(email, fullName);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "No se pudo enviar la invitación." };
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

export async function resendInvite(formData: FormData) {
  const session = await requireSession();
  if (session.role !== "admin" || session.mode !== "remote") redirect("/admin/usuarios");
  if (!hasServiceRole()) {
    redirect(`/admin/usuarios?error=${encodeURIComponent("Falta la clave de servicio en el servidor para reenviar invitaciones.")}`);
  }
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from("cms_profiles").select("id, full_name").eq("email", email).maybeSingle();
  const profile = data as { id: string; full_name: string } | null;
  if (!profile) redirect(`/admin/usuarios?error=${encodeURIComponent("Ese correo no está en el equipo.")}`);
  try {
    await sendStaffInvite(email, profile.full_name);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo reenviar la invitación.";
    redirect(`/admin/usuarios?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios?aviso=invitado");
}

export async function staffAccessLink(email: string): Promise<{ link: string } | { error: string }> {
  const session = await requireSession();
  if (session.role !== "admin" || session.mode !== "remote") return { error: "Solo un administrador puede crear el enlace." };
  if (!hasServiceRole()) return { error: "Falta la clave de servicio en el servidor para crear el enlace." };
  const normalized = email.trim().toLowerCase();
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from("cms_profiles").select("id").eq("email", normalized).maybeSingle();
  if (!data) return { error: "Ese correo no está en el equipo." };
  try {
    return { link: await createStaffAccessLink(normalized) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo crear el enlace." };
  }
}

export async function updateUser(formData: FormData) {
  const session = await requireSession();
  if (session.role !== "admin" || session.mode !== "remote") redirect("/admin/usuarios");
  const userId = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");
  const active = formData.get("active") === "1";
  if (!ROLES.has(role as Role)) redirect("/admin/usuarios");
  if (userId === session.userId && (role !== "admin" || !active)) {
    redirect(`/admin/usuarios?error=${encodeURIComponent("No puedes quitarte el acceso de administrador.")}`);
  }
  await keepOneAdmin(userId, role === "admin" && active);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("cms_profiles").update({ role, active }).eq("id", userId);
  if (error) redirect(`/admin/usuarios?error=${encodeURIComponent("No se pudo actualizar el usuario.")}`);
  await store().audit({ actorId: session.userId, action: "update-user", resource: "users", recordId: userId });
  redirect("/admin/usuarios?aviso=usuario");
}

export async function removeUser(formData: FormData) {
  const session = await requireSession();
  if (session.role !== "admin" || session.mode !== "remote") redirect("/admin/usuarios");
  if (!hasServiceRole()) {
    redirect(`/admin/usuarios?error=${encodeURIComponent("Falta la clave de servicio en el servidor para quitar el acceso.")}`);
  }
  const userId = String(formData.get("id") ?? "");
  if (!userId) redirect("/admin/usuarios");
  if (userId === session.userId) {
    redirect(`/admin/usuarios?error=${encodeURIComponent("No puedes quitar tu propio acceso.")}`);
  }
  await keepOneAdmin(userId, false);

  const admin = createSupabaseAdminClient();
  const { data } = await admin.from("cms_profiles").select("id, email").eq("id", userId).maybeSingle();
  const profile = data as { id: string; email: string } | null;
  if (!profile) redirect(`/admin/usuarios?error=${encodeURIComponent("Esa persona ya no está en el equipo.")}`);

  try {
    await revokeStaffAuth(profile.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo quitar el acceso.";
    redirect(`/admin/usuarios?error=${encodeURIComponent(message)}`);
  }

  const removed = await admin.from("cms_profiles").delete().eq("id", profile.id);
  if (removed.error) {
    redirect(`/admin/usuarios?error=${encodeURIComponent("Se cerró su cuenta de acceso, pero sigue en la lista. Vuelve a pulsar Eliminar.")}`);
  }
  await store().audit({ actorId: session.userId, action: "remove-user", resource: "users", recordId: profile.id });
  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios?aviso=quitado");
}
