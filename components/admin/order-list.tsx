"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveOrder } from "@/app/admin/content-actions";
import { STATUS_LABELS, type Status } from "@/cms/text";
import { Badge, Button, ButtonLink, EmptyState, Input, Notice } from "@/components/admin/ui";

export type OrderRow = {
  id: string;
  href: string;
  title: string;
  status: Status;
  meta?: string;
  stamp?: string;
  publicHref?: string;
};

const TONE: Record<Status, "green" | "amber" | "neutral"> = {
  published: "green",
  draft: "amber",
  archived: "neutral",
};

export function OrderList({
  resourceKey,
  rows: initialRows,
  canEdit,
  emptyLabel,
}: {
  resourceKey: string;
  rows: OrderRow[];
  canEdit: boolean;
  emptyLabel: string;
}) {
  const [rows, setRows] = useState(initialRows);
  const [query, setQuery] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const filtering = query.trim().length > 0;
  const visible = filtering ? rows.filter((row) => row.title.toLowerCase().includes(query.trim().toLowerCase())) : rows;
  const hasDates = rows.some((row) => row.stamp);

  function commit(next: OrderRow[]) {
    setRows(next);
    setDirty(true);
    setSaved(false);
    setError(null);
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    commit(next);
  }

  function reorder(fromId: string, toId: string) {
    if (fromId === toId) return;
    const from = rows.findIndex((row) => row.id === fromId);
    const to = rows.findIndex((row) => row.id === toId);
    if (from < 0 || to < 0) return;
    const next = [...rows];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commit(next);
  }

  function sortAlpha() {
    commit([...rows].sort((a, b) => a.title.localeCompare(b.title, "es")));
  }

  function sortByDate() {
    commit(
      [...rows].sort((a, b) => {
        if (!a.stamp && !b.stamp) return 0;
        if (!a.stamp) return 1;
        if (!b.stamp) return -1;
        return b.stamp.localeCompare(a.stamp);
      }),
    );
  }

  function persist() {
    startTransition(async () => {
      const result = await saveOrder(resourceKey, rows.map((row) => row.id));
      if (!result.ok) {
        setError(result.error);
        setSaved(false);
        return;
      }
      setDirty(false);
      setSaved(true);
      setError(null);
    });
  }

  if (!rows.length) return <EmptyState>{emptyLabel}</EmptyState>;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar"
          aria-label="Buscar en la lista"
          className="max-w-xs"
        />
        {canEdit ? (
          <>
            <Button type="button" variant="outline" onClick={sortAlpha}>
              Ordenar de la A a la Z
            </Button>
            {hasDates ? (
              <Button type="button" variant="outline" onClick={sortByDate}>
                Ordenar por fecha
              </Button>
            ) : null}
            <Button type="button" onClick={persist} disabled={!dirty || pending}>
              {pending ? "Guardando…" : "Guardar orden"}
            </Button>
          </>
        ) : null}
      </div>
      {canEdit ? (
        <p className="mb-3 text-sm text-zinc-500">
          {filtering
            ? "Borra la búsqueda para mover filas."
            : "Arrastra una fila, o usa Subir y Bajar. Lo de arriba se ve primero en el sitio."}
        </p>
      ) : null}
      {saved ? (
        <div className="mb-3">
          <Notice tone="green">Listo. El orden se guardó y ya se ve en el sitio.</Notice>
        </div>
      ) : null}
      {error ? (
        <div className="mb-3">
          <Notice tone="red">{error}</Notice>
        </div>
      ) : null}
      {!visible.length ? (
        <EmptyState>Nada coincide con esa búsqueda.</EmptyState>
      ) : (
        <ul className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {visible.map((row) => {
            const index = rows.findIndex((item) => item.id === row.id);
            return (
              <li
                key={row.id}
                className={`flex flex-wrap items-center gap-3 border-b border-zinc-100 px-3 py-3 last:border-b-0 ${dragging === row.id ? "bg-zinc-50" : ""}`}
                onDragOver={(event) => {
                  if (!canEdit || filtering || !dragging) return;
                  event.preventDefault();
                  reorder(dragging, row.id);
                }}
              >
                {canEdit ? (
                  <button
                    type="button"
                    draggable={!filtering}
                    aria-label={`Arrastrar ${row.title}`}
                    className="grid size-9 shrink-0 cursor-grab place-items-center rounded-md text-zinc-400 hover:bg-zinc-100 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={filtering}
                    onDragStart={() => setDragging(row.id)}
                    onDragEnd={() => setDragging(null)}
                  >
                    <GripIcon />
                  </button>
                ) : null}
                <div className="min-w-0 flex-1">
                  <Link href={row.href} className="text-sm font-medium text-zinc-900 underline-offset-2 hover:underline">
                    {row.title}
                  </Link>
                  {row.meta ? <p className="truncate text-xs text-zinc-500">{row.meta}</p> : null}
                </div>
                <Badge tone={TONE[row.status]}>{STATUS_LABELS[row.status]}</Badge>
                {row.publicHref ? (
                  <ButtonLink href={row.publicHref} variant="outline" size="sm" target="_blank" rel="noopener noreferrer">
                    Ver
                  </ButtonLink>
                ) : null}
                {canEdit ? (
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" size="sm" disabled={filtering || index === 0} onClick={() => move(index, -1)} aria-label={`Subir ${row.title}`}>
                      Subir
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={filtering || index === rows.length - 1}
                      onClick={() => move(index, 1)}
                      aria-label={`Bajar ${row.title}`}
                    >
                      Bajar
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function GripIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor">
      <circle cx="4" cy="3" r="1.2" />
      <circle cx="10" cy="3" r="1.2" />
      <circle cx="4" cy="7" r="1.2" />
      <circle cx="10" cy="7" r="1.2" />
      <circle cx="4" cy="11" r="1.2" />
      <circle cx="10" cy="11" r="1.2" />
    </svg>
  );
}
