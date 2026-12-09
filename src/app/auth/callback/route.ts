import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const locale = searchParams.get("locale") === "en" || request.cookies.get("devis_locale")?.value === "en" ? "en" : "fr";
  const requested = searchParams.get("next");
  const next = requested && /^\/(?:en\/account|dashboard)(?:\/|$)/.test(requested) && !requested.includes("\\") ? requested : locale === "en" ? "/en/account" : "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}${locale === "en" ? "/en/login" : "/connexion"}?error=lien_invalide`);
}
