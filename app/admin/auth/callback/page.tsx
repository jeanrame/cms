"use client";

import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function AuthCallbackPage() {
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const code = params.get("code");
    const tokenHash = params.get("token_hash") ?? hash.get("token_hash");
    const type = params.get("type") ?? hash.get("type");
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");

    async function enter() {
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          window.location.assign("/admin/auth/clave");
          return;
        }
      }
      if (
        tokenHash &&
        (type === "invite" || type === "magiclink" || type === "email" || type === "signup" || type === "recovery")
      ) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
        if (!error) {
          window.location.assign("/admin/auth/clave");
          return;
        }
      }
      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (!error) {
          window.location.assign("/admin/auth/clave");
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      window.location.assign(data.session ? "/admin" : "/admin/login?error=enlace");
    }

    void enter();
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-zinc-50 px-4">
      <p className="text-sm text-zinc-600">Entrando…</p>
    </main>
  );
}
