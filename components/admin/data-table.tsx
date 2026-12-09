"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState, Input } from "@/components/admin/ui";

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: { id: string; href: string; cells: string[] }[];
}) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => row.cells.some((cell) => cell.toLowerCase().includes(needle)));
  }, [query, rows]);

  if (!rows.length) return <EmptyState>Todavía no hay registros.</EmptyState>;

  return (
    <div className="space-y-3">
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar" aria-label="Buscar" className="max-w-xs" />
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead className="border-b border-zinc-100 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              {columns.map((column) => (
                <th key={column} className="px-4 py-3 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="border-b border-zinc-50 last:border-0 hover:bg-zinc-50">
                {row.cells.map((cell, index) => (
                  <td key={`${row.id}-${index}`} className="px-4 py-3 text-zinc-800">
                    {index === 0 ? (
                      <Link href={row.href} className="font-medium text-zinc-900 underline-offset-2 hover:underline">
                        {cell || "Sin título"}
                      </Link>
                    ) : (
                      cell
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length ? <p className="px-4 py-6 text-sm text-zinc-500">Nada coincide con esa búsqueda.</p> : null}
      </div>
    </div>
  );
}
