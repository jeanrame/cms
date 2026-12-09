import "server-only";

import { createClient } from "@supabase/supabase-js";
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL, hasServiceRole } from "@/lib/supabase/env";

export function createSupabaseAdminClient() {
  if (!hasServiceRole()) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY.");
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
