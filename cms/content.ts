import "server-only";

import { siteNameFrom } from "@/cms/resources";
import { sectionsFrom } from "@/cms/sections";
import { sortEntries, store, storeMode } from "@/cms/store";
import type { Entry, PageDoc } from "@/cms/types";

export async function listPublished(type: string) {
  const db = store();
  const entries =
    storeMode() === "remote" && "listPublished" in db
      ? await remotePublished(type)
      : (await db.listEntries(type)).filter((entry) => entry.status === "published");
  return sortEntries(type, entries);
}

async function remotePublished(type: string) {
  const { remoteStore } = await import("@/cms/remote-store");
  return remoteStore.listPublished(type);
}

export async function getPublished(type: string, slug: string) {
  if (storeMode() === "remote") {
    const { remoteStore } = await import("@/cms/remote-store");
    return remoteStore.getPublishedBySlug(type, slug);
  }
  const entries = await store().listEntries(type);
  return entries.find((entry) => entry.slug === slug && entry.status === "published") ?? null;
}

export async function readPage(key: string): Promise<PageDoc | null> {
  if (storeMode() === "remote") {
    const { remoteStore } = await import("@/cms/remote-store");
    return remoteStore.getPage(key, { public: true });
  }
  return store().getPage(key);
}

export async function readSettings() {
  const page = await readPage("settings");
  return page?.data ?? {};
}

export async function publicSiteName() {
  return siteNameFrom(await readSettings());
}

export async function readSections() {
  const page = await readPage("sections");
  return sectionsFrom(page?.data);
}

export function coverOf(entry: Entry) {
  const cover = entry.data.cover;
  if (!cover || typeof cover !== "object") return null;
  const record = cover as Record<string, unknown>;
  if (typeof record.url !== "string" || !record.url) return null;
  return { url: record.url, alt: typeof record.alt === "string" ? record.alt : "" };
}
