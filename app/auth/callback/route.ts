// app/auth/callback/route.ts
import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const SIX_HOURS_IN_SECONDS = 6 * 60 * 60;

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next");

  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const origin = configuredSiteUrl || request.nextUrl.origin;

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}${safeNext}`);
      response.cookies.set("dompetku_login_time", String(Date.now()), {
        path: "/",
        maxAge: SIX_HOURS_IN_SECONDS,
        sameSite: "lax",
        secure: origin.startsWith("https://"),
      });
      return response;
    }
    // Email was confirmed on Supabase's server, e.g. link opened on a different browser/device
    return NextResponse.redirect(`${origin}/auth/login?verified=1`);
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      const response = NextResponse.redirect(`${origin}${safeNext}`);
      response.cookies.set("dompetku_login_time", String(Date.now()), {
        path: "/",
        maxAge: SIX_HOURS_IN_SECONDS,
        sameSite: "lax",
        secure: origin.startsWith("https://"),
      });
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/auth/login?verified=1`);
}
