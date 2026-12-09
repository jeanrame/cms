import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";

export const dynamic = "force-dynamic";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
