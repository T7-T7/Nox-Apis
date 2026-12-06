import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const path = request.nextUrl.pathname;
  const protectedRoutes = ["/keys", "/playground", "/usage", "/upgrade", "/settings", "/chat", "/dashboard", "/organizations"];
  const protectedRoute = protectedRoutes.some(route => path === route || path.startsWith(`${route}/`));
  const onboardingRoute = path === "/onboarding" || path.startsWith("/onboarding/");
  const authRoute = path === "/login" || path === "/signup";

  if (!url || !key) {
    if (protectedRoute || onboardingRoute) {
      const destination = new URL("/login", request.url);
      destination.searchParams.set("next", `${path}${request.nextUrl.search}`);
      return NextResponse.redirect(destination);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if ((protectedRoute || onboardingRoute) && !claims) {
    const destination = new URL("/login", request.url);
    destination.searchParams.set("next", `${path}${request.nextUrl.search}`);
    return copyCookies(response, NextResponse.redirect(destination));
  }

  if (claims && (protectedRoute || onboardingRoute)) {
    const { data: status, error } = await supabase.rpc("bmg_get_onboarding_status");
    const onboarding = status as { required?: boolean; completed?: boolean } | null;
    const needsOnboarding = !error && onboarding?.required === true && onboarding.completed !== true;
    if (needsOnboarding && !onboardingRoute) {
      return copyCookies(response, NextResponse.redirect(new URL("/onboarding", request.url)));
    }
    if (onboardingRoute && !needsOnboarding) {
      return copyCookies(response, NextResponse.redirect(new URL("/dashboard", request.url)));
    }
    if (error && protectedRoute) {
      return copyCookies(response, NextResponse.redirect(new URL("/onboarding?error=status", request.url)));
    }
    if (error && onboardingRoute) {
      response.headers.set("Cache-Control", "private, no-store, max-age=0");
      return response;
    }
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
  }

  if (authRoute && claims) {
    return copyCookies(response, NextResponse.redirect(new URL("/dashboard", request.url)));
  }

  return response;
}

function copyCookies(source: NextResponse, destination: NextResponse) {
  source.cookies.getAll().forEach(cookie => destination.cookies.set(cookie));
  source.headers.forEach((value, name) => {
    if (name.toLowerCase() === "cache-control" || name.toLowerCase() === "expires" || name.toLowerCase() === "pragma") {
      destination.headers.set(name, value);
    }
  });
  return destination;
}

export const config = {
  matcher: [
    "/keys", "/playground", "/usage", "/upgrade", "/settings", "/chat",
    "/dashboard/:path*", "/organizations/:path*", "/onboarding/:path*",
    "/onboarding", "/login", "/signup",
  ],
};
