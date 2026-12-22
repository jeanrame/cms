import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowed = new Set<EmailOtpType>(["invite", "magiclink", "email", "signup", "recovery"]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const login = new URL("/admin/login?error=enlace", url.origin);

  if (!tokenHash || !type || !allowed.has(type as EmailOtpType)) {
    return NextResponse.redirect(login);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: type as EmailOtpType,
  });
  if (error) return NextResponse.redirect(login);

  return NextResponse.redirect(new URL("/admin/auth/clave", url.origin));
}
