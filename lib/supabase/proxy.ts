import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  ATTRIBUTION_MAX_AGE,
  AUTH_PAGES,
  PROTECTED_PREFIXES,
  REF_COOKIE,
  UTM_COOKIE,
  isSupabaseConfigured,
} from "@/lib/config";

/** First-touch capture of ?ref= and utm_* params into cookies. */
function captureAttribution(request: NextRequest, response: NextResponse) {
  const params = request.nextUrl.searchParams;
  const ref = params.get("ref");
  if (ref && /^[A-Za-z0-9]{4,16}$/.test(ref) && !request.cookies.get(REF_COOKIE)) {
    response.cookies.set(REF_COOKIE, ref.toUpperCase(), {
      maxAge: ATTRIBUTION_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  }

  const utm: Record<string, string> = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
    const v = params.get(key);
    if (v) utm[key] = v.slice(0, 100);
  }
  if (Object.keys(utm).length && !request.cookies.get(UTM_COOKIE)) {
    response.cookies.set(UTM_COOKIE, JSON.stringify(utm), {
      maxAge: ATTRIBUTION_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  }
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    captureAttribution(request, response);
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        },
      },
    },
  );

  // Do not put code between createServerClient and getUser(): it refreshes the session.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
  const isAuthPage = AUTH_PAGES.includes(path);

  const redirectTo = (pathname: string, next?: string) => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = "";
    if (next) url.searchParams.set("next", next);
    const redirect = NextResponse.redirect(url);
    // Carry refreshed auth cookies over to the redirect.
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  };

  if (!user && isProtected) return redirectTo("/login", path);
  if (user && isAuthPage) return redirectTo("/earn");

  captureAttribution(request, response);
  return response;
}
