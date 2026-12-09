import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";
import { getBillingSummary, isSubscriptionActive } from "@/lib/billing/entitlements";
import { BillingPortalButton } from "./billing-portal-button";

const STATUS_LABELS: Record<string, string> = {
  draft: "Incomplete",
  uploaded: "Document received",
  extraction_pending: "Analysis in progress",
  extracted: "Preview available",
  payment_pending: "Select an offer",
  paid: "Full report",
  review_pending: "Human review",
  needs_information: "Clarification requested",
  approved: "Report reviewed",
  delivered: "Report available",
  error: "To verify",
  refunded: "Case closed",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value));
}

function speciesLabel(species: string) {
  return species === "chien" ? "Dog" : species === "chat" ? "Cat" : "Other pet";
}

export const metadata = { title:"Your account",robots:{index:false,follow:false} };
export default async function DashboardPage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/en/login");
  }

  const supabase = await createClient();
  const [{ data: pets }, { data: cases }, { data: reminders }, billing] = await Promise.all([
    supabase
      .from("pets")
      .select("id, name, species, breed, birth_date, approximate_age, weight_kg, color, photo_path, archived_at")
      .eq("user_id", user.id)
      .is("archived_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("cases")
      .select("id, pet_id, status, payment_status, document_type, document_title, detected_total_amount, currency, created_at, pets(name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("pet_reminders")
      .select("id, pet_id, title, due_date, completed_at, pets(name)")
      .eq("user_id", user.id)
      .is("completed_at", null)
      .gte("due_date", new Date().toISOString().slice(0, 10))
      .order("due_date", { ascending: true })
      .limit(5),
    getBillingSummary(user.id),
  ]);

  const caseIds = (cases ?? []).map((item) => item.id);
  const { data: previewEvents } = caseIds.length
    ? await supabase
        .from("analytics_events")
        .select("case_id, metadata")
        .eq("user_id", user.id)
        .eq("event_name", "public_preview_created")
        .in("case_id", caseIds)
    : { data: [] as Array<{ case_id: string; metadata: unknown }> };

  const tokenByCase = new Map<string, string>();
  for (const event of previewEvents ?? []) {
    const token = (event.metadata as { token?: unknown } | null)?.token;
    if (typeof token === "string" && token) tokenByCase.set(event.case_id, token);
  }

  const photoUrls = new Map<string, string>();
  await Promise.all(
    (pets ?? []).map(async (pet) => {
      if (!pet.photo_path) return;
      const { data } = await supabase.storage.from("pet-photos").createSignedUrl(pet.photo_path, 60 * 60);
      if (data?.signedUrl) photoUrls.set(pet.id, data.signedUrl);
    })
  );

  const subscriptionActive = isSubscriptionActive(billing.subscription?.status);
  const hasPets = Boolean(pets?.length);
  const casesByPet = new Map<string, NonNullable<typeof cases>>();
  for (const item of cases ?? []) {
    if (!item.pet_id) continue;
    const current = casesByPet.get(item.pet_id) ?? [];
    current.push(item);
    casesByPet.set(item.pet_id, current);
  }

  return (
    <main lang="en" className="min-h-screen bg-[#f4f7f4] px-5 py-8 text-[#173b35] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/en" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0c5b50] text-lg font-semibold text-white">DV</span>
            <div>
              <p className="text-lg font-semibold tracking-[-0.02em] text-[#123f38]">DevisVéto</p>
              <p className="text-[10px] font-semibold uppercase text-[#78908a]">Your account</p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/en/account/settings" className="rounded-full border border-[#cddbd6] bg-white px-4 py-2.5 text-sm font-semibold text-[#45665f] hover:bg-[#f1f6f4]">
              Settings
            </Link>
            <Link href="/en/account/pets/new" className="rounded-full bg-[#0c5b50] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(12,91,80,0.2)] hover:bg-[#084d44]">
              Add a pet
            </Link>
          </div>
        </header>

        <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
          <div className="rounded-[30px] bg-[#123f38] px-6 py-8 text-white shadow-[0_24px_70px_rgba(18,63,56,0.18)] sm:px-9">
            <p className="text-xs font-semibold uppercase text-[#9fcfc1]">{hasPets ? "Your account" : "Get started"}</p>
            <h1 className="mt-3 max-w-3xl font-serif text-4xl sm:text-5xl">
              {hasPets ? "Find your pets and all your analyses." : "Add your first pet."}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#c4d7d2]">
              {hasPets
                ? "Estimates, invoices, paid reports, PDFs, weights and reminders remain linked to your account."
                : "You only need your pet's name and species. You can complete the rest later."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={hasPets ? "/en/analyze" : "/en/account/pets/new"} className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#123f38] hover:bg-[#eef5f2]">
                {hasPets ? "Add an estimate or invoice" : "Create a pet record"}
              </Link>
              {hasPets && (
                <span className="rounded-full bg-white/10 px-5 py-3 text-sm font-semibold text-[#d5e4e0]">
                  {pets?.length ?? 0} {(pets?.length ?? 0) > 1 ? "pets" : "pet"} · {cases?.length ?? 0} document{(cases?.length ?? 0) > 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>

          <div className={`rounded-[30px] border p-6 shadow-[0_18px_50px_rgba(31,78,67,0.09)] ${subscriptionActive ? "border-[#acd1c5] bg-[#eaf5f1]" : "border-[#dce7e2] bg-white"}`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase text-[#5d8179]">DevisVéto Plus</p>
                <h2 className="mt-2 font-serif text-3xl text-[#123f38]">
                  {subscriptionActive ? "Your subscription is active" : "DevisVéto Plus · $6.90/month"}
                </h2>
              </div>
              <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#397268] shadow-sm">
                {billing.creditBalance}/3 credits
              </span>
            </div>
            {subscriptionActive ? (
              <>
                <p className="mt-4 text-sm leading-6 text-[#526f68]">You receive one credit each month, usable for any of your pets.</p>
                {billing.subscription?.current_period_end && (
                  <p className="mt-3 text-xs font-semibold text-[#78908a]">
                    Next renewal: {formatDate(billing.subscription.current_period_end)}
                    {billing.subscription.cancel_at_period_end ? " · cancellation scheduled" : ""}
                  </p>
                )}
                <div className="mt-5"><BillingPortalButton /></div>
              </>
            ) : (
              <>
                <ul className="mt-4 space-y-2 text-sm font-semibold leading-6 text-[#526f68]">
                  <li>✓ The report linked to your preview is included</li>
                  <li>✓ One new credit each month</li>
                  <li>✓ Up to three available credits</li>
                  <li>✓ Use for any of your pets</li>
                </ul>
                <p className="mt-5 text-xs leading-5 text-[#78908a]">This plan is offered after a preview. You can cancel at any time.</p>
              </>
            )}
          </div>
        </section>

        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-[#5d8179]">Your pets</p>
              <h2 className="mt-2 font-serif text-3xl text-[#123f38]">Pet records and timelines</h2>
            </div>
            {hasPets && <Link href="/en/account/pets/new" className="text-sm font-semibold text-[#0c5b50]">+ Add a pet</Link>}
          </div>

          {!pets?.length ? (
            <div className="mt-6 rounded-[26px] border-2 border-dashed border-[#c9ddd6] bg-white/70 px-6 py-12 text-center">
              <p className="font-serif text-3xl text-[#123f38]">No pets added yet.</p>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#6c837d]">You only need the name and species.</p>
              <Link href="/en/account/pets/new" className="mt-6 inline-flex rounded-full bg-[#0c5b50] px-5 py-3 text-sm font-semibold text-white">Add my pet</Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {pets.map((pet) => {
                const petCases = casesByPet.get(pet.id) ?? [];
                const latest = petCases[0];
                const photoUrl = photoUrls.get(pet.id);
                return (
                  <Link key={pet.id} href={`/en/account/pets/${pet.id}`} className="group rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.06)] transition hover:-translate-y-1 hover:border-[#9fc9bc] hover:shadow-[0_20px_55px_rgba(31,78,67,0.12)]">
                    <div className="flex items-start justify-between gap-4">
                      <div
                        role="img"
                        aria-label={`Photo of ${pet.name}`}
                        className="flex h-20 w-20 items-center justify-center rounded-[24px] bg-[#e7f3ee] bg-cover bg-center text-2xl font-semibold text-[#245f55]"
                        style={photoUrl ? { backgroundImage: `url(${photoUrl})` } : undefined}
                      >
                        {!photoUrl && (pet.species === "chien" ? "🐕" : pet.species === "chat" ? "🐈" : "🐾")}
                      </div>
                      <span className="rounded-full bg-[#f2f6f4] px-3 py-1 text-[11px] font-semibold text-[#5d8179]">{petCases.length} document{petCases.length > 1 ? "s" : ""}</span>
                    </div>
                    <h3 className="mt-5 font-serif text-3xl text-[#123f38] group-hover:text-[#0c5b50]">{pet.name}</h3>
                    <p className="mt-1 text-sm font-semibold text-[#78908a]">{[speciesLabel(pet.species), pet.breed].filter(Boolean).join(" · ")}</p>
                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-[#f5f8f7] px-3 py-2.5">
                        <p className="text-[9px] font-semibold uppercase text-[#8a9e99]">Weight</p>
                        <p className="mt-1 text-sm font-semibold text-[#315f57]">{pet.weight_kg ? `${Number(pet.weight_kg)} kg` : "Not entered"}</p>
                      </div>
                      <div className="rounded-xl bg-[#f5f8f7] px-3 py-2.5">
                        <p className="text-[9px] font-semibold uppercase text-[#8a9e99]">Latest document</p>
                        <p className="mt-1 truncate text-sm font-semibold text-[#315f57]">{latest?.document_title || (latest ? STATUS_LABELS[latest.status] ?? latest.status : "No document")}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <div className="mt-8 grid gap-7 lg:grid-cols-2">
          <section className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.06)]">
            <p className="text-xs font-semibold uppercase text-[#5d8179]">Recent documents</p>
            <h2 className="mt-2 font-serif text-2xl text-[#123f38]">Your latest analyses</h2>
            <div className="mt-5 space-y-3">
              {(cases ?? []).slice(0, 5).map((item) => {
                const relation = item.pets as unknown as { name: string } | Array<{ name: string }> | null;
                const petName = Array.isArray(relation) ? relation[0]?.name : relation?.name;
                const token = tokenByCase.get(item.id);
                const href = token ? `/apercu/${token}` : `/en/account/pets/${item.pet_id ?? ""}`;
                const paid = item.payment_status === "succeeded";
                return (
                  <Link key={item.id} href={href} className="flex items-center justify-between gap-4 rounded-2xl border border-[#e0e9e6] px-4 py-3 hover:border-[#a9cec2]">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#315f57]">{item.document_title || (item.document_type === "facture" ? "Veterinary invoice" : "Veterinary estimate")}</p>
                      <p className="mt-1 text-xs text-[#78908a]">{petName || "Pet"} · {formatDate(item.created_at)}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${paid ? "bg-[#dff0ea] text-[#28695e]" : "bg-[#edf6f2] text-[#397268]"}`}>
                      {paid ? "Complete" : STATUS_LABELS[item.status] ?? item.status}
                    </span>
                  </Link>
                );
              })}
              {!cases?.length && <p className="text-sm text-[#78908a]">You have not added any documents yet.</p>}
            </div>
          </section>

          <section className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.06)]">
            <p className="text-xs font-semibold uppercase text-[#5d8179]">Upcoming</p>
            <h2 className="mt-2 font-serif text-2xl text-[#123f38]">Upcoming reminders</h2>
            <div className="mt-5 space-y-3">
              {(reminders ?? []).map((reminder) => {
                const relation = reminder.pets as unknown as { name: string } | Array<{ name: string }> | null;
                const petName = Array.isArray(relation) ? relation[0]?.name : relation?.name;
                return (
                  <Link key={reminder.id} href={`/en/account/pets/${reminder.pet_id}`} className="flex items-center justify-between gap-4 rounded-2xl border border-[#e0e9e6] px-4 py-3 hover:border-[#a9cec2]">
                    <div>
                      <p className="text-sm font-semibold text-[#315f57]">{reminder.title}</p>
                      <p className="mt-1 text-xs text-[#78908a]">{petName || "Pet"}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#9b664e]">{formatDate(reminder.due_date)}</span>
                  </Link>
                );
              })}
              {!reminders?.length && <p className="text-sm text-[#78908a]">No upcoming reminders.</p>}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
