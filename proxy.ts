import { NextResponse, type NextRequest } from "next/server";
import { withRefreshedSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return withRefreshedSession(request);
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
