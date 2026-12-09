import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ROLE_RANK, canWrite, type Role } from "@/cms/text";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Session = {
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  mode: "local" | "remote";
};

const COOKIE = "cms_dev_session";

function secret() {
  return process.env.CMS_DEV_SECRET?.trim() || "cms-template-dev-only";
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function localSessionToken(email: string) {
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readLocalToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email?: string; exp?: number };
    if (!data.email || !data.exp || data.exp < Date.now()) return null;
    return data.email;
  } catch {
    return null;
  }
}

export const getSession = cache(async (): Promise<Session | null> => {
  if (!isSupabaseConfigured) {
    const token = (await cookies()).get(COOKIE)?.value;
    const email = readLocalToken(token);
    if (!email) return null;
    return { userId: "local", email, fullName: "Editor local", role: "admin", mode: "local" };
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from("cms_profiles")
    .select("email, full_name, role, active")
    .eq("id", data.user.id)
    .maybeSingle();
  const row = profile as { email: string; full_name: string; role: Role; active: boolean } | null;
  if (!row?.active) return null;
  if (row.role !== "viewer" && row.role !== "editor" && row.role !== "admin") return null;
  return {
    userId: data.user.id,
    email: row.email,
    fullName: row.full_name || row.email,
    role: row.role,
    mode: "remote",
  };
});

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function requireRole(min: Role) {
  const session = await requireSession();
  if (ROLE_RANK[session.role] < ROLE_RANK[min]) return { session, allowed: false as const };
  return { session, allowed: true as const };
}

export async function setLocalSession(email: string) {
  (await cookies()).set(COOKIE, localSessionToken(email), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearLocalSession() {
  (await cookies()).delete(COOKIE);
}

export { canWrite };
