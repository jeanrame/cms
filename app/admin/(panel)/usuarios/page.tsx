import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UsersManager } from "@/components/admin/users-manager";
import { PageHeader } from "@/components/admin/ui";
import { requireSession } from "@/cms/session";
import type { Role } from "@/cms/text";
import type { StaffUser } from "@/cms/types";
import { staffPresence } from "@/lib/cms/invite";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Usuarios" };

export default async function UsersPage() {
  const session = await requireSession();
  if (session.role !== "admin") notFound();

  let users: StaffUser[] = [];
  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("cms_profiles").select("id, email, full_name, role, active").order("email");
    users = ((data ?? []) as { id: string; email: string; full_name: string; role: Role; active: boolean }[]).map((row) => ({
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role,
      active: row.active,
    }));
  }
  const presence = isSupabaseConfigured ? await staffPresence(users.map((user) => user.email)) : null;
  const pending = users
    .filter((user) => user.id !== session.userId && presence !== null && !presence.get(user.email.toLowerCase())?.accepted)
    .map((user) => user.email.toLowerCase());

  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Las cuentas entran por invitación. Al abrir el enlace, esa persona elige su contraseña."
      />
      <UsersManager
        users={users}
        pendingInvites={pending}
        currentUserId={session.userId}
        local={!isSupabaseConfigured}
      />
    </>
  );
}
