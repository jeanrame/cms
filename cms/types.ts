import type { LeadStatus, Role, Status } from "@/cms/text";

export type Entry = {
  id: string;
  type: string;
  slug: string;
  status: Status;
  sort: number;
  coverId: string | null;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type EntryInput = {
  id?: string;
  type: string;
  slug: string;
  status: Status;
  sort: number;
  coverId: string | null;
  data: Record<string, unknown>;
};

export type PageDoc = {
  key: string;
  data: Record<string, unknown>;
  updatedAt: string;
};

export type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: LeadStatus;
  source: string;
  createdAt: string;
};

export type MediaAsset = {
  id: string;
  url: string;
  path: string;
  alt: string;
  mime: string;
  createdAt: string;
};

export type StaffUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  active: boolean;
};

export type AuditInput = {
  actorId: string | null;
  action: string;
  resource: string;
  recordId?: string;
};

export type StoreMode = "local" | "remote";
