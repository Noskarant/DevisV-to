import Link from "next/link";
import { notFound } from "next/navigation";
import { getBillingSummary, isSubscriptionActive } from "@/lib/billing/entitlements";
import { loadPublicPreview } from "@/lib/public-preview/data";
import { buildReportViewModel, formatMoney } from "@/lib/public-preview/report";
import type { PreviewLine } from "@/lib/public-preview/types";
import { PurchaseOptions } from "./checkout-button";
import { ReportActions } from "./report-actions";

export const dynamic = "force-dynamic";
export const metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

const sectionClass = "rounded-[28px] border border-[#d7e5e0] bg-white p-6 shadow-[0_16px_44px_rgba(31,78,67,0.08)] sm:p-9";
const eyebrowClass = "text-[12px] font-semibold uppercase tracking-[0.09em] text-[#4f786f]";
const bodyClass = "text-base leading-8 text-[#3e6159]";

function BrandMark() {
  return (
    <svg aria-hidden="true" className="h-10 w-10" viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="15" fill="#0C5B50" />
      <path d="M17.5 12.5h10.8l5.2 5.2v17.8h-16V12.5Z" fill="white" fillOpacity="0.96" />
      <path d="M28 12.5v5.8h5.5" stroke="#A8D8C8" strokeWidth="2" />
      <path d="M21 24h9M21 29h6" stroke="#0C5B50" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M14.6 19.2c1.3-1.5 3.7-.7 3.7 1.3 0 1.5-1.9 2.8-3.7 4-1.8-1.2-3.7-2.5-3.7-4 0-2 2.4-2.8 3.7-1.3Z" fill="#EF8E72" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 20 20" fill="none">
      <rect x="4" y="8" width="12" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="M7 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 20 20" fill="none">
      <path d="M10 3v9m0 0 3.5-3.5M10 12 6.5 8.5M4 15.5h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function readingStatus(line: PreviewLine, locale: "fr" | "en" = "fr") {
  if(locale === "en") return ({clear:"Clearly stated in the document",uncertain:"Reading to verify",missing:"Not specified in the document",possibly_included:"Possibly included in a bundled line"} as const)[line.reading_status];
  const labels = {
    clear: "Lu clairement dans le document",
    uncertain: "Lecture à vérifier",
    missing: "Non précisé dans le document",
    possibly_included: "Possiblement inclus dans une ligne globale",
  } as const;
  return labels[line.reading_status];
}

function statusClass(line: PreviewLine) {
  return line.reading_status === "clear"
    ? "bg-[#e4f2ec] text-[#26675b]"
    : line.reading_status === "missing"
      ? "bg-[#fff0ea] text-[#914a35]"
      : "bg-[#fff5dc] text-[#785b20]";
}

function SourceEvidence({
  line,
  token,
  canOpenDocument,
  locale = "fr",
}: {
  line: PreviewLine;
  token: string;
  canOpenDocument: boolean;
  locale?: "fr" | "en";
}) {
  const tr = (fr:string,en:string)=>locale==="en"?en:fr;
  return (
    <div className="mt-5 rounded-[20px] border border-[#d5e4df] bg-[#fbfcfb] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${statusClass(line)}`}>
            {readingStatus(line, locale)}
          </span>
          {line.source_page && <span className="text-sm font-semibold text-[#527169]">{tr("Source : page","Source: page")} {line.source_page}</span>}
        </div>
        {canOpenDocument && line.source_page && (
          <a
            href={`/api/public/document/${token}#page=${line.source_page}`}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold text-[#0c5b50] underline decoration-[#8fc0b1] underline-offset-4"
          >
            {tr("Voir cette ligne dans le document","View this line in the original document")}
          </a>
        )}
      </div>
      {line.source_quote ? (
        <blockquote className="mt-4 border-l-[3px] border-[#8fc7b7] pl-4 text-base leading-7 text-[#45665f]">
          « {line.source_quote} »
        </blockquote>
      ) : (
        <p className="mt-4 text-base leading-7 text-[#5e7871]">
          {tr("L’extrait exact n’a pas pu être isolé automatiquement. La ligne reste marquée à vérifier.","The exact extract could not be isolated automatically. This line remains flagged for checking.")}
        </p>
      )}
    </div>
  );
}

function ExplainedLine({
  line,
  token,
  currency,
  canOpenDocument,
  locale = "fr",
}: {
  line: PreviewLine;
  token: string;
  currency: string;
  canOpenDocument: boolean;
  locale?: "fr" | "en";
}) {
  const tr = (fr:string,en:string)=>locale==="en"?en:fr;
  const missing = line.elements_to_confirm.length ? line.elements_to_confirm : line.clarification ? [line.clarification] : [];

  return (
    <article className="rounded-[24px] border border-[#d8e5e1] bg-white p-5 shadow-[0_8px_24px_rgba(31,78,67,0.055)] sm:p-7">
      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0">
          <p className="text-xl font-semibold leading-7 text-[#174a42]">{line.original_label}</p>
          <p className="mt-1.5 text-sm font-semibold uppercase tracking-[0.08em] text-[#627e77]">{line.category}</p>
        </div>
        <p className="shrink-0 text-lg font-semibold text-[#123f38]">{formatMoney(line.amount, currency, locale)}</p>
      </div>

      <SourceEvidence line={line} token={token} canOpenDocument={canOpenDocument} locale={locale} />

      <div className="mt-4 rounded-[20px] bg-[#edf6f2] px-5 py-5">
        <p className={eyebrowClass}>{tr("Ce que cela signifie","What this means")}</p>
        <p className="mt-3 text-base leading-8 text-[#345b53]">{line.explanation}</p>
      </div>

      {(line.explicit_elements.length > 0 || missing.length > 0) && (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {line.explicit_elements.length > 0 && (
            <div className="rounded-[20px] border border-[#d7e5e0] bg-white px-5 py-5">
              <p className={eyebrowClass}>{tr("Ce qui est écrit","What is stated")}</p>
              <ul className="mt-3 space-y-2.5 text-base leading-7 text-[#3f625a]">
                {line.explicit_elements.map((item) => <li key={item} className="flex gap-2.5"><span className="font-semibold text-[#0c6a5d]">✓</span><span>{item}</span></li>)}
              </ul>
            </div>
          )}
          {missing.length > 0 && (
            <div className="rounded-[20px] border border-[#f0d8cf] bg-[#fff7f3] px-5 py-5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.09em] text-[#9b563f]">{tr("À confirmer avec la clinique","To clarify with the clinic")}</p>
              <ul className="mt-3 space-y-2.5 text-base leading-7 text-[#714b3f]">
                {missing.map((item) => <li key={item} className="flex gap-2.5"><span className="font-semibold">•</span><span>{item}</span></li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {line.suggested_question && (
        <div className="mt-4 rounded-[20px] border border-[#c8e0d7] bg-[#e6f3ee] px-5 py-5">
          <p className={eyebrowClass}>{tr("Question à poser","Question to ask")}</p>
          <p className="mt-3 text-base font-semibold leading-7 text-[#204f47]">« {line.suggested_question} »</p>
        </div>
      )}
    </article>
  );
}

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const data = await loadPublicPreview(token);
  if (!data) notFound();

  const billing = await getBillingSummary(data.caseRow.user_id);
  const report = buildReportViewModel(data);
  const { preview, pet, paid } = report;
  const locale = preview.locale ?? "fr";
  const tr = (fr:string,en:string)=>locale==="en"?en:fr;
  const accessReturning = query.payment === "success" && !paid;
  const representativeLine = report.representativeLine;
  const lockedLines = preview.lines.filter((line) => line !== representativeLine);
  const visibleQuestions = paid ? preview.questions : report.priorityQuestions.slice(0, 1);
  const lockedQuestionCount = Math.max(preview.questions.length - visibleQuestions.length, 0);
  const visibleClarifications = paid ? report.toConfirm : report.toConfirm.slice(0, 1);
  const lockedClarificationCount = Math.max(report.toConfirm.length - visibleClarifications.length, 0);
  const title = locale === "en" ? `Your ${report.documentLabel === "Devis" ? "estimate" : "invoice"} for ${pet?.name || "your pet"} has been analysed` : `${report.documentLabel === "Devis" ? "Le devis" : "La facture"} de ${pet?.name || "votre animal"} a été analysé`;

  return (
    <main lang={locale} className="min-h-screen bg-[#f3f7f4] text-[#173b35]">
      <header className="border-b border-[#dce7e2] bg-white/95">
        <div className="mx-auto flex h-[72px] max-w-[1380px] items-center justify-between px-5 sm:px-8">
          <Link href={locale === "en" ? "/en" : "/"} className="flex items-center gap-3">
            <BrandMark />
            <span className="text-lg font-semibold tracking-[-0.02em] text-[#123f38]">DevisVéto</span>
          </Link>
          <div className="flex items-center gap-3">
            {pet?.id && <Link href={`${locale === "en" ? "/en/account/pets" : "/dashboard/animaux"}/${pet.id}`} className="hidden text-sm font-semibold text-[#365f57] hover:text-[#0c5b50] sm:block">{tr("Fiche de","Pet record:")} {pet.name}</Link>}
            <div className="rounded-full bg-[#e5f2ed] px-3.5 py-1.5 text-xs font-semibold text-[#2c6a5e]">{tr("Lien privé","Private link")}</div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1380px] px-5 py-9 sm:px-8 sm:py-12">
        <section className="mb-8 rounded-[30px] bg-[#123f38] px-6 py-8 text-white shadow-[0_24px_60px_rgba(18,63,56,0.18)] sm:px-10 sm:py-10">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#a8d3c7]">{paid ? tr("Votre rapport complet","Your full report") : tr("Résultat de la lecture","Your document preview")}</p>
          <h1 className="mt-3 max-w-5xl font-serif text-3xl font-semibold leading-tight tracking-[-0.025em] sm:text-5xl">{title}</h1>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="rounded-[20px] bg-white/11 px-5 py-5"><p className="text-xs font-semibold uppercase tracking-[0.09em] text-[#b6d6ce]">{tr("Total indiqué","Stated total")}</p><p className="mt-2 text-2xl font-semibold">{formatMoney(preview.total_amount, preview.currency, locale)}</p></div>
            <div className="rounded-[20px] bg-white/11 px-5 py-5"><p className="text-xs font-semibold uppercase tracking-[0.09em] text-[#b6d6ce]">{tr("Prestations reconnues","Services identified")}</p><p className="mt-2 text-2xl font-semibold">{preview.lines.length}</p></div>
            <div className="rounded-[20px] bg-white/11 px-5 py-5"><p className="text-xs font-semibold uppercase tracking-[0.09em] text-[#b6d6ce]">{tr("À confirmer","To clarify")}</p><p className="mt-2 text-2xl font-semibold">{report.toConfirm.length}</p></div>
          </div>
          <p className="mt-6 max-w-5xl text-base leading-8 text-[#d2e3df]">{tr("Nous avons retrouvé les lignes et les montants du document.","We identified the lines and amounts in your document.")} {paid ? tr("Commencez par la synthèse, puis consultez chaque prestation et sa preuve source.","Start with the summary, then review each service and its source.") : tr("Voici le principal point à comprendre avant de répondre à la clinique.","Here is the main point to understand before speaking with the clinic.")}</p>
        </section>

        {accessReturning && <div className="mb-6 rounded-[20px] border border-[#efd5a9] bg-[#fff9ed] px-5 py-4 text-base font-semibold text-[#71531e]">{tr("Votre accès est en cours de confirmation par Stripe. Actualisez cette page dans quelques instants si nécessaire.","Stripe is confirming your access. Refresh this page shortly if needed.")}</div>}

        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="space-y-7">
            {paid && (
              <section className={sectionClass}>
                <p className={eyebrowClass}>{tr("Avant de répondre à la clinique","Before speaking with your vet")}</p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.025em] text-[#123f38] sm:text-[36px]">{tr("L’essentiel en cinq minutes.","The essentials in five minutes.")}</h2>
                <p className="mt-5 text-base leading-8 text-[#3d6158] sm:text-lg sm:leading-9">{report.summaryParagraph}</p>
                <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {report.keyFacts.map((fact) => <div key={fact} className="rounded-[20px] bg-[#edf5f1] px-5 py-5 text-base font-semibold leading-6 text-[#28564d]">{fact}</div>)}
                </div>
                <div className="mt-8 grid gap-7 md:grid-cols-2">
                  <div>
                    <p className={eyebrowClass}>{tr("Trois faits essentiels","Three key facts")}</p>
                    <ul className="mt-4 space-y-3 text-base leading-7 text-[#3e6159]">
                      {report.clearlyIndicated.slice(0, 3).map((item) => <li key={item} className="flex gap-2.5"><span className="font-semibold text-[#0c6a5d]">✓</span><span>{item}</span></li>)}
                    </ul>
                  </div>
                  <div>
                    <p className={eyebrowClass}>{tr("Trois questions prioritaires","Three priority questions")}</p>
                    <ol className="mt-4 space-y-3 text-base leading-7 text-[#28564d]">
                      {report.priorityQuestions.map((item, index) => <li key={item} className="flex gap-2.5"><span className="font-semibold">{index + 1}.</span><span>{item}</span></li>)}
                    </ol>
                  </div>
                </div>
              </section>
            )}

            <section className={sectionClass}>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className={eyebrowClass}>{tr("Explication reliée au document","Source-linked explanations")}</p>
                  <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.025em] text-[#123f38] sm:text-[36px]">{paid ? tr("Chaque prestation, expliquée clairement.","Every service, clearly explained.") : tr("Une prestation complexe, expliquée entièrement.","One complex service, fully explained.")}</h2>
                </div>
                <span className="text-sm font-semibold text-[#55736c]">{report.sourceCoverage}% {tr("des lignes reliées à un extrait","of items linked to source text")}</span>
              </div>
              <div className="mt-8 space-y-5">
                {(paid ? preview.lines : [representativeLine]).map((line) => (
                  <ExplainedLine
                    key={`${line.original_label}-${line.source_page}`}
                    line={line}
                    token={token}
                    currency={preview.currency}
                    canOpenDocument={paid}
                    locale={locale}
                  />
                ))}
              </div>

              {!paid && lockedLines.length > 0 && (
                <div className="mt-7 border-t border-[#dfe9e5] pt-7">
                  <p className={eyebrowClass}>{tr("Toutes les autres lignes reconnues","Other identified line items")}</p>
                  <div className="mt-4 space-y-2.5">
                    {lockedLines.map((line) => (
                      <div key={`${line.original_label}-locked`} className="flex items-center justify-between gap-4 rounded-[18px] border border-[#dce7e3] px-4 py-4">
                        <div className="min-w-0"><p className="truncate text-base font-semibold text-[#28564d]">{line.original_label}</p><p className="mt-1 text-sm text-[#617c75]">{line.category}{line.source_page ? ` · page ${line.source_page}` : ""}</p></div>
                        <div className="flex shrink-0 items-center gap-3"><span className="text-base font-semibold text-[#204f47]">{formatMoney(line.amount, preview.currency, locale)}</span><LockIcon /></div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-5 text-center text-base font-semibold leading-7 text-[#45665f]">{tr("Les libellés et montants restent visibles. Seules les explications, les vérifications et les actions sont réservées au rapport complet.","Labels and amounts remain visible. Explanations, checks and actions are reserved for the full report.")}</p>
                </div>
              )}
            </section>

            <section className="grid gap-6 md:grid-cols-2">
              <div className={sectionClass}>
                <p className={eyebrowClass}>{tr("Principal point à clarifier","Main point to clarify")}</p>
                <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.02em] text-[#123f38]">{tr("Ce que le document ne précise pas.","What the document does not specify.")}</h2>
                <div className="mt-5 space-y-3">
                  {visibleClarifications.length ? visibleClarifications.map((item) => <div key={item} className="rounded-[18px] bg-[#fff6f1] px-5 py-4 text-base font-semibold leading-7 text-[#714b3f]">{item}</div>) : <p className={bodyClass}>{tr("Aucun point majeur n’a été relevé dans les informations lisibles.","No major issue was identified in the readable information.")}</p>}
                  {lockedClarificationCount > 0 && <div className="flex items-center gap-2 rounded-[18px] border border-dashed border-[#cadbd5] px-4 py-4 text-base font-semibold text-[#526f68]"><LockIcon /> {lockedClarificationCount} autre{lockedClarificationCount > 1 ? "s" : ""} point{lockedClarificationCount > 1 ? "s" : ""}</div>}
                </div>
              </div>
              <div className={sectionClass}>
                <p className={eyebrowClass}>{tr("Question personnalisée","Personalised question")}</p>
                <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.02em] text-[#123f38]">{tr("Prête à poser à la clinique.","Ready to ask your vet.")}</h2>
                <div className="mt-5 space-y-3">
                  {visibleQuestions.map((question, index) => <div key={question} className="rounded-[18px] bg-[#e7f3ee] px-5 py-4 text-base font-semibold leading-7 text-[#28564d]"><span className="mr-2">{index + 1}.</span>{question}</div>)}
                  {lockedQuestionCount > 0 && <div className="flex items-center gap-2 rounded-[18px] border border-dashed border-[#cadbd5] px-4 py-4 text-base font-semibold text-[#526f68]"><LockIcon /> {lockedQuestionCount} autre{lockedQuestionCount > 1 ? "s" : ""} question{lockedQuestionCount > 1 ? "s" : ""}</div>}
                </div>
              </div>
            </section>

            {paid && report.categoryTotals.length > 0 && (
              <section className={sectionClass}>
                <p className={eyebrowClass}>{tr("Répartition factuelle du montant","Factual breakdown")}</p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.025em] text-[#123f38]">{tr("Comment le total se répartit.","How the total is composed.")}</h2>
                <div className="mt-7 divide-y divide-[#dfe9e5]">
                  {report.categoryTotals.map((item) => <div key={item.category} className="flex items-center justify-between gap-5 py-4.5 first:pt-0"><span className="text-base font-semibold text-[#28564d]">{item.category}{item.percentage !== null ? ` · ${item.percentage} %` : ""}</span><span className="text-base font-semibold text-[#123f38]">{formatMoney(item.amount, preview.currency, locale)}</span></div>)}
                </div>
                <p className="mt-6 text-sm leading-6 text-[#5f7972]">{tr("Cette répartition reprend uniquement les montants lisibles. Elle ne permet pas de conclure qu’un tarif est normal, anormal ou justifié.","This breakdown uses only readable amounts. It does not judge whether any price is normal or justified.")}</p>
              </section>
            )}

            {paid && report.documentChecks.length > 0 && (
              <section className={sectionClass}>
                <p className={eyebrowClass}>{tr("Contrôles factuels automatiques","Automated factual checks")}</p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.025em] text-[#123f38]">{tr("Ce qui a été vérifié sans interprétation.","What has been checked factually.")}</h2>
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {report.documentChecks.map((check) => <div key={check.key} className={`rounded-[20px] border px-5 py-5 ${check.status === "attention" ? "border-[#efd3c8] bg-[#fff7f3]" : check.status === "ok" ? "border-[#c9ded6] bg-[#edf5f1]" : "border-[#d9e5e1] bg-[#fafcfb]"}`}><p className="text-base font-semibold text-[#204f47]">{check.label}</p><p className="mt-3 text-base leading-7 text-[#46675f]">{check.detail}</p></div>)}
                </div>
              </section>
            )}

            {paid && (
              <section className={sectionClass}>
                <p className={eyebrowClass}>{tr("Préparer l’échange","Prepare your conversation")}</p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.025em] text-[#123f38]">{tr("Vos questions et un e-mail prêt à envoyer.","Your questions and a ready-to-send email.")}</h2>
                {report.emailBody && <div className="mt-6 whitespace-pre-wrap rounded-[20px] bg-[#edf5f1] px-5 py-5 text-base leading-8 text-[#3b6057]"><p className="mb-3 font-semibold text-[#204f47]">{tr("Objet :","Subject:")} {report.emailSubject}</p>{report.emailBody}</div>}
                <div className="mt-6"><ReportActions questions={preview.questions} priorityQuestions={report.priorityQuestions} emailSubject={report.emailSubject} emailBody={report.emailBody} locale={locale} /></div>
              </section>
            )}

            {paid && report.comparison && (
              <section className={sectionClass}>
                <p className={eyebrowClass}>{tr("Comparaison avec la version précédente","Comparison with the previous version")}</p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.025em] text-[#123f38]">{tr("Ce qui a changé dans le document.","What changed in the document.")}</h2>
                {report.comparison.totalDelta !== null && <p className="mt-5 text-xl font-semibold text-[#204f47]">{tr("Écart total :","Total difference:")} {report.comparison.totalDelta > 0 ? "+" : ""}{formatMoney(report.comparison.totalDelta, preview.currency, locale)}</p>}
                <div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-[20px] bg-[#edf5f1] p-5"><p className="text-base font-semibold">{tr("Lignes ajoutées","Added items")}</p><p className="mt-3 text-base leading-7 text-[#46675f]">{report.comparison.added.length ? report.comparison.added.join(" · ") : tr("Aucune","None")}</p></div><div className="rounded-[20px] bg-[#fff7f3] p-5"><p className="text-base font-semibold">{tr("Lignes retirées","Removed items")}</p><p className="mt-3 text-base leading-7 text-[#654f48]">{report.comparison.removed.length ? report.comparison.removed.join(" · ") : tr("Aucune","None")}</p></div></div>
                {report.comparison.changed.length > 0 && <div className="mt-4 space-y-2.5">{report.comparison.changed.map((item) => <div key={item.label} className="flex items-center justify-between rounded-[18px] border border-[#d7e5e0] px-5 py-4 text-base"><span className="font-semibold">{item.label}</span><span>{formatMoney(item.before, preview.currency, locale)} → {formatMoney(item.after, preview.currency, locale)}</span></div>)}</div>}
                <p className="mt-6 text-base leading-7 text-[#46675f]">{report.comparison.resolvedClarifications} point{report.comparison.resolvedClarifications > 1 ? "s" : ""} semble{report.comparison.resolvedClarifications > 1 ? "nt" : ""} désormais précisé{report.comparison.resolvedClarifications > 1 ? "s" : ""}. {report.comparison.remainingClarifications} reste{report.comparison.remainingClarifications > 1 ? "nt" : ""} à confirmer.</p>
              </section>
            )}

            {!paid && (
              <section className={sectionClass}>
                <p className={eyebrowClass}>{tr("Votre rapport complet contient","Your full report includes")}</p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.025em] text-[#123f38]">{tr("Tout ce qu’il faut pour appeler la clinique sereinement.","Everything you need for a clearer conversation with your vet.")}</h2>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[18px] bg-[#edf5f1] px-5 py-5 text-base font-semibold">{preview.lines.length} prestations expliquées et reliées au document</div>
                  <div className="rounded-[18px] bg-[#edf5f1] px-5 py-5 text-base font-semibold">{report.toConfirm.length} points à confirmer</div>
                  <div className="rounded-[18px] bg-[#edf5f1] px-5 py-5 text-base font-semibold">{preview.questions.length} questions personnalisées</div>
                  <div className="rounded-[18px] bg-[#edf5f1] px-5 py-5 text-base font-semibold">Répartition de {formatMoney(preview.total_amount, preview.currency, locale)} et contrôles factuels</div>
                  <div className="rounded-[18px] bg-[#edf5f1] px-5 py-5 text-base font-semibold">{tr("E-mail prêt à envoyer à la clinique","Ready-to-send email to the clinic")}</div>
                  <div className="rounded-[18px] bg-[#edf5f1] px-5 py-5 text-base font-semibold">{tr("PDF privé et vérification documentaire humaine","Private PDF and human document review")}</div>
                </div>
              </section>
            )}

            <section className="rounded-[28px] bg-[#123f38] p-7 text-white shadow-[0_16px_44px_rgba(18,63,56,0.15)] sm:p-9">
              <p className="text-[12px] font-semibold uppercase tracking-[0.09em] text-[#a8d3c7]">{tr("Conclusion neutre","Neutral conclusion")}</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.025em]">{tr("Ce que le document permet de comprendre.","What the document tells you.")}</h2>
              <p className="mt-5 text-base leading-8 text-[#e0ebe8] sm:text-lg sm:leading-9">{report.conclusion}</p>
            </section>
          </div>

          <aside className="lg:sticky lg:top-6">
            <div className="rounded-[28px] border border-[#d5e4df] bg-white p-6 shadow-[0_22px_55px_rgba(31,78,67,0.12)]">
              {paid ? (
                <>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e2f1eb] text-2xl text-[#0c5b50]">✓</div>
                  <p className={`mt-5 ${eyebrowClass}`}>{tr("Rapport complet disponible","Full report available")}</p>
                  <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight tracking-[-0.025em] text-[#123f38]">{tr("Gardez une version claire sous la main.","Keep a clear copy on hand.")}</h2>
                  <a href={`/api/public/report/${token}`} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0c5b50] px-4 py-4 text-base font-semibold text-white hover:bg-[#084d44]"><DownloadIcon /> {tr("Télécharger le PDF privé","Download private PDF")}</a>
                  <Link href={pet?.id ? `${locale === "en" ? "/en/account/pets" : "/dashboard/animaux"}/${pet.id}` : locale === "en" ? "/en/account" : "/dashboard"} className="mt-3 inline-flex w-full justify-center rounded-full border border-[#c5d8d1] px-4 py-3.5 text-base font-semibold text-[#365f57] hover:bg-[#f1f6f4]">{tr("Retrouver la fiche de","Open the record for")} {pet?.name || tr("mon animal","my pet")}</Link>
                  {report.revisionEligibleUntil && pet?.id && <Link href={`${locale === "en" ? "/en/analyze" : "/analyser"}?pet_id=${pet.id}`} className="mt-3 inline-flex w-full justify-center rounded-full border border-[#c5d8d1] px-4 py-3.5 text-center text-base font-semibold leading-6 text-[#365f57] hover:bg-[#f1f6f4]">{tr("Comparer gratuitement une version révisée avant le","Compare a revised estimate for free until")} {new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", { dateStyle: "medium" }).format(new Date(report.revisionEligibleUntil))}</Link>}
                  <div className="mt-5 rounded-[18px] bg-[#f1f6f4] px-5 py-5"><p className="text-base font-semibold text-[#28564d]">{report.reviewState.label}</p><p className="mt-2 text-sm leading-6 text-[#526f68]">{report.reviewState.detail}</p></div>
                </>
              ) : (
                <>
                  <p className={eyebrowClass}>{tr("Recevoir le rapport complet","Get the full report")}</p>
                  <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight tracking-[-0.025em] text-[#123f38]">{preview.lines.length} explications et un plan d’action concret.</h2>
                  <div className="mt-5 rounded-[18px] bg-[#edf5f1] px-5 py-5 text-base leading-7 text-[#3d6158]">{preview.lines.length} explications · {report.toConfirm.length} points à confirmer · {preview.questions.length} questions · contrôles factuels · e-mail · PDF privé</div>
                  <div className="mt-6"><PurchaseOptions token={token} creditBalance={billing.creditBalance} subscriptionActive={isSubscriptionActive(billing.subscription?.status)} lineCount={preview.lines.length} locale={locale} /></div>
                  <div className="mt-5 rounded-[18px] bg-[#f1f6f4] px-5 py-4 text-sm font-semibold leading-6 text-[#526f68]">{report.reviewState.label}. Le contrôle porte sur la fidélité au document, jamais sur la nécessité des soins ou le niveau du tarif.</div>
                </>
              )}
            </div>
            <div className="mt-5 rounded-[20px] border border-[#d7e5e0] bg-white/90 px-5 py-5"><p className="text-base font-semibold text-[#28564d]">{tr("Votre document reste privé","Your document remains private")}</p><p className="mt-3 text-sm leading-6 text-[#526f68]">{tr("Lien non indexé, téléchargement protégé, aucun cache public. Le document reste dans votre espace jusqu’à ce que vous le supprimiez depuis les paramètres.","Non-indexed link, protected download and no public cache. The document remains in your account until you delete it in settings.")}</p></div>
            <div className="mt-3 rounded-[20px] border border-[#d7e5e0] bg-white/85 px-5 py-5 text-sm leading-6 text-[#526f68]">{tr("DevisVéto explique le document. Le service ne juge ni la nécessité des soins ni le caractère normal d’un tarif.","DevisVéto explains the document. It does not judge the necessity of care or the level of fees.")}</div>
          </aside>
        </div>
      </div>
    </main>
  );
}
