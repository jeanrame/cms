"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/admin/ui";

export type NavSection = { title?: string; items: { href: string; label: string; exact?: boolean }[] };

export function AdminNav({ sections }: { sections: NavSection[] }) {
  const pathname = usePathname();
  return (
    <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {sections.map((section) => (
        <div key={section.title ?? section.items[0]?.href}>
          {section.title ? (
            <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{section.title}</p>
          ) : null}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "block rounded-md px-2 py-1.5 text-sm",
                      active ? "bg-zinc-100 font-medium text-zinc-900" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
