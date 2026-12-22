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

export function sortEntries(_type: string, entries: Entry[]) {
  return [...entries].sort((a, b) => a.sort - b.sort || a.createdAt.localeCompare(b.createdAt));
}
