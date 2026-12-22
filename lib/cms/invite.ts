import "server-only";

import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL, hasServiceRole, isSupabaseConfigured } from "@/lib/supabase/env";

function adminClient() {
  if (!isSupabaseConfigured || !hasServiceRole()) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, flowType: "implicit" },
  });
}

export async function siteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ?? "";
  if (configured) return configured;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function inviteRedirectUrl() {
  return `${await siteOrigin()}/admin/auth/callback`;
}

async function confirmUrl() {
  return `${await siteOrigin()}/admin/auth/confirm`;
}

async function inviteError(message: string) {
  const text = message.toLowerCase();
  if (text.includes("rate limit") || text.includes("over_email_send_rate_limit")) {
    return "Supabase limitó los correos. Usa Copiar enlace y mándaselo tú, o espera unos minutos.";
  }
  if (text.includes("redirect")) {
    const origin = await siteOrigin();
    return `Supabase rechazó el enlace de retorno. En Authentication → URL Configuration añade ${origin}/admin/auth/callback y ${origin}/admin/auth/confirm.`;
  }
  if (text.includes("already") || text.includes("registered") || text.includes("already been registered")) {
    return "exists";
  }
  if (text.includes("sending") || text.includes("smtp") || text.includes("mail")) {
    return "Supabase no pudo entregar el correo. Revisa la carpeta de spam. Si no llega, usa Copiar enlace.";
  }
  return `No se pudo enviar la invitación. ${message}`;
}

async function findAuthUser(email: string) {
  const admin = adminClient();
  if (!admin) return null;
  const normalized = email.trim().toLowerCase();
  for (let page = 1; page <= 10; page += 1) {
    const listed = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (listed.error || listed.data.users.length === 0) return null;
    const user = listed.data.users.find((item) => item.email?.toLowerCase() === normalized);
    if (user) return user;
    if (listed.data.users.length < 200) return null;
  }
  return null;
}

export async function sendStaffInvite(email: string, fullName = "") {
  const admin = adminClient();
  if (!admin) throw new Error("El servidor no puede enviar invitaciones todavía.");

  const redirectTo = await inviteRedirectUrl();
  const name = fullName.trim();
  const invited = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: name ? { full_name: name } : undefined,
  });
  if (!invited.error && invited.data.user) return invited.data.user.id;

  const mapped = await inviteError(invited.error?.message ?? "No se pudo enviar la invitación.");
  if (mapped !== "exists") throw new Error(mapped);

  const existing = await findAuthUser(email);
  if (!existing) throw new Error("Ese correo ya tiene cuenta, pero no se encontró.");
  if (name) {
    await admin.auth.admin.updateUserById(existing.id, {
      user_metadata: { ...existing.user_metadata, full_name: name },
    });
  }
  const magic = await admin.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
  });
  if (magic.error) throw new Error(await inviteError(magic.error.message));
  return existing.id;
}

export type StaffPresence = {
  accepted: boolean;
};

export async function staffPresence(emails: string[]) {
  const admin = adminClient();
  if (!admin || emails.length === 0) return null;
  const wanted = new Set(emails.map((email) => email.toLowerCase()));
  const found = new Map<string, StaffPresence>();

  for (let page = 1; page <= 10; page += 1) {
    const listed = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (listed.error) return found.size === 0 ? null : found;
    if (listed.data.users.length === 0) break;
    for (const user of listed.data.users) {
      const email = user.email?.toLowerCase();
      if (!email || !wanted.has(email)) continue;
      found.set(email, { accepted: Boolean(user.last_sign_in_at) });
    }
    if (listed.data.users.length < 200 || found.size === wanted.size) break;
  }
  return found;
}

export async function createStaffAccessLink(email: string) {
  const admin = adminClient();
  if (!admin) throw new Error("El servidor no puede crear el enlace todavía.");

  const redirectTo = await inviteRedirectUrl();
  const confirm = await confirmUrl();
  const types = ["magiclink", "recovery", "invite"] as const;
  let lastError = "Supabase no devolvió el enlace.";
  for (const type of types) {
    const created = await admin.auth.admin.generateLink({ type, email, options: { redirectTo } });
    const token = created.data.properties?.hashed_token;
    const kind = created.data.properties?.verification_type;
    if (token && kind) {
      const link = new URL(confirm);
      link.searchParams.set("token_hash", token);
      link.searchParams.set("type", kind);
      return link.toString();
    }
    if (created.error) {
      const mapped = await inviteError(created.error.message);
      if (mapped !== "exists") lastError = mapped;
    }
  }
  throw new Error(lastError);
}

export async function revokeStaffAuth(userId: string) {
  const admin = adminClient();
  if (!admin) throw new Error("El servidor no puede quitar el acceso todavía.");
  const removed = await admin.auth.admin.deleteUser(userId, false);
  if (removed.error) throw new Error("No se pudo quitar la cuenta. Sigue pudiendo entrar.");
}
