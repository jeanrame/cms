import "server-only";

import { localStore } from "@/cms/local-store";
import { remoteStore } from "@/cms/remote-store";
import type { Entry } from "@/cms/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function storeMode() {
  return isSupabaseConfigured ? "remote" : "local";
}

export function store() {
  return isSupabaseConfigured ? remoteStore : localStore;
}

export function sortEntries(type: string, entries: Entry[]) {
  const copy = [...entries];
  if (type === "event") {
    return copy.sort((a, b) => String(a.data.starts_at ?? "").localeCompare(String(b.data.starts_at ?? "")));
  }
  if (type === "post") {
    return copy.sort((a, b) => String(b.data.published_at ?? "").localeCompare(String(a.data.published_at ?? "")));
  }
  return copy.sort((a, b) => a.sort - b.sort || b.updatedAt.localeCompare(a.updatedAt));
}
