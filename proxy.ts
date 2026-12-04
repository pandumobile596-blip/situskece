import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Skip static assets, images and the postback endpoint (providers call it server-to-server).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/postback|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
