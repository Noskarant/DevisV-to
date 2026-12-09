import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const locale = body?.locale === "en" ? "en" : "fr";
  const tr = (fr:string,en:string) => locale === "en" ? en : fr;
  try {
    const user = await requireUser();
    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json(
        { error: tr("La gestion de l’abonnement est temporairement indisponible.","Subscription management is temporarily unavailable.") },
        { status: 503 }
      );
    }

    const supabase = createAdminClient();
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .not("stripe_customer_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!subscription?.stripe_customer_id) {
      return NextResponse.json({ error: tr("Aucun abonnement à gérer.","No subscription to manage.") }, { status: 404 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      locale,
      return_url: `${appUrl}${locale === "en" ? "/en/account" : "/dashboard"}`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[BILLING_PORTAL]", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: tr("Impossible d’ouvrir la gestion de l’abonnement.","Could not open subscription management.") }, { status: 500 });
  }
}
