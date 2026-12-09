"use client";

import { useState } from "react";

type Plan = "single" | "monthly" | "credit";

export function PurchaseOptions({
  token,
  creditBalance,
  subscriptionActive,
  lineCount,
  locale = "fr",
}: {
  token: string;
  creditBalance: number;
  subscriptionActive: boolean;
  lineCount: number;
  locale?: "fr" | "en";
}) {
  const tr = (fr:string,en:string)=>locale==="en"?en:fr;
  const [loading, setLoading] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPlus, setShowPlus] = useState(false);

  async function startCheckout(plan: Plan) {
    setLoading(plan);
    setError(null);
    try {
      const response = await fetch("/api/public/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, plan, locale }),
      });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error || tr("L’accès n’a pas pu être préparé.","Access could not be prepared."));
      window.location.assign(payload.url);
    } catch (caught) {
      setLoading(null);
      setError(caught instanceof Error ? caught.message : tr("Une erreur est survenue.","An error occurred."));
    }
  }

  if (subscriptionActive && creditBalance > 0) {
    return (
      <div>
        <div className="rounded-2xl border border-[#a9cfc3] bg-[#eaf5f1] p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5d8179]">DevisVéto Plus</p>
              <p className="mt-1 text-lg font-semibold text-[#174f46]">{creditBalance} crédit{creditBalance > 1 ? "s" : ""} disponible{creditBalance > 1 ? "s" : ""}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#397268]">{tr("Inclus","Included")}</span>
          </div>
          <button
            type="button"
            onClick={() => startCheckout("credit")}
            disabled={loading !== null}
            className="mt-5 w-full rounded-full bg-[#0c5b50] px-5 py-4 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(12,91,80,0.2)] transition hover:-translate-y-0.5 hover:bg-[#084d44] disabled:cursor-wait disabled:opacity-65"
          >
            {loading === "credit" ? tr("Ouverture du rapport…","Opening report…") : locale === "en" ? `Use one credit and view all ${lineCount} explanations` : `Utiliser 1 crédit et voir les ${lineCount} explications`}
          </button>
        </div>
        <button
          type="button"
          onClick={() => startCheckout("single")}
          disabled={loading !== null}
          className="mt-3 w-full rounded-full border border-[#cbdcd6] bg-white px-5 py-3 text-sm font-semibold text-[#45665f] hover:bg-[#f1f6f4] disabled:opacity-60"
        >
          {tr("Débloquer séparément — 8,90 €","Unlock separately — €8.90")}
        </button>
        {error && <p className="mt-3 text-center text-xs font-semibold text-[#a34f39]">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => startCheckout("single")}
        disabled={loading !== null}
        className="w-full rounded-[22px] border-2 border-[#79ae9e] bg-[#edf7f3] p-5 text-left transition hover:-translate-y-0.5 hover:border-[#4f9380] disabled:cursor-wait disabled:opacity-65"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5d8179]">{tr("Rapport unique","Single report")}</p>
          <span className="rounded-full bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#397268]">{tr("Le plus simple","Simplest option")}</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-serif text-4xl font-semibold tracking-[-0.025em] text-[#123f38]">{tr("8,90 €","€8.90")}</span>
          <span className="text-xs font-semibold text-[#78908a]">{tr("une seule fois","one-time")}</span>
        </div>
        <p className="mt-3 text-sm leading-6 text-[#526f68]">{tr("Toutes les explications, les contrôles factuels, les questions et le PDF privé. Aucun abonnement.","All explanations, factual checks, questions and the private PDF. No subscription.")}</p>
        <span className="mt-5 flex w-full justify-center rounded-full bg-[#0c5b50] px-4 py-3.5 text-sm font-semibold text-white">
          {loading === "single" ? tr("Ouverture de Stripe…","Opening Stripe…") : locale === "en" ? `View all ${lineCount} explanations — €8.90` : `Voir les ${lineCount} explications — 8,90 €`}
        </span>
      </button>

      {!subscriptionActive && (
        <div className="mt-3">
          {!showPlus ? (
            <button
              type="button"
              onClick={() => setShowPlus(true)}
              className="w-full rounded-full border border-[#d7e4df] bg-white px-5 py-3 text-sm font-semibold text-[#45665f] hover:bg-[#f5f8f7]"
            >
              {tr("J’ai plusieurs animaux ou documents — voir DevisVéto Plus","I have several pets or documents — see DevisVéto Plus")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startCheckout("monthly")}
              disabled={loading !== null}
              className="w-full rounded-[22px] border border-[#d7e4df] bg-white p-5 text-left transition hover:border-[#a9c9bf] disabled:cursor-wait disabled:opacity-65"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#78908a]">DevisVéto Plus</p>
                <span className="text-sm font-semibold text-[#123f38]">{tr("6,90 € / mois","€6.90/month")}</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-[#647d77]">{tr("Ce rapport est inclus, puis 1 nouveau crédit chaque mois, cumulable jusqu’à 3. Résiliable à tout moment depuis les paramètres.","This report is included, then one new credit each month, with up to three available. Cancel at any time in settings.")}</p>
              <span className="mt-4 flex w-full justify-center rounded-full border border-[#bfd5ce] px-4 py-3 text-sm font-semibold text-[#315f57]">
                {loading === "monthly" ? tr("Ouverture de Stripe…","Opening Stripe…") : tr("Choisir DevisVéto Plus — 6,90 € / mois","Choose DevisVéto Plus — €6.90/month")}
              </span>
            </button>
          )}
        </div>
      )}

      {subscriptionActive && creditBalance === 0 && (
        <p className="mt-3 rounded-2xl bg-[#fff8f4] px-4 py-3 text-xs font-semibold leading-5 text-[#805a4c]">
          {tr("Votre abonnement est actif, mais aucun crédit n’est disponible actuellement. Le prochain crédit sera ajouté au renouvellement.","Your subscription is active, but no credit is currently available. Your next credit will be added on renewal.")}
        </p>
      )}
      {error && <p className="mt-3 text-center text-xs font-semibold text-[#a34f39]">{error}</p>}
      <p className="mt-4 text-center text-[11px] leading-5 text-[#879a95]">{tr("Sécurisé par Stripe · aucune option présélectionnée","Secured by Stripe · no preselected option")}</p>
    </div>
  );
}
