import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PetForm } from "../pet-form";
import {
  addReminderAction,
  addWeightAction,
  archivePetAction,
  completeReminderAction,
  updatePetAction,
} from "@/app/dashboard/animaux/actions";

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  uploaded: "Document received",
  extraction_pending: "Analysis in progress",
  extracted: "Preview available",
  payment_pending: "Payment pending",
  paid: "Full report unlocked",
  review_pending: "Human review",
  needs_information: "Information requested",
  approved: "Report reviewed",
  delivered: "Report available",
  error: "To verify",
  refunded: "Refunded",
};

function formatMoney(amount: number | null, currency = "EUR") {
  if (amount === null || !Number.isFinite(Number(amount))) return null;
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(Number(amount));
}

function formatDate(value?: string | null) {
  if (!value) return "Not provided";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value));
}

function InfoBlock({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="rounded-2xl bg-[#f5f8f7] px-4 py-3">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#78908a]">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm font-semibold leading-6 text-[#315f57]">{value || "Not provided"}</p>
    </div>
  );
}

export const metadata={title:"Pet record",robots:{index:false,follow:false}};
export default async function PetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/en/login");
  }

  const { id } = await params;
  const supabase = await createClient();
  const [{ data: pet }, { data: cases }, { data: reminders }, { data: weights }] = await Promise.all([
    supabase.from("pets").select("*").eq("id", id).eq("user_id", user.id).maybeSingle(),
    supabase
      .from("cases")
      .select(
        "id, status, document_type, document_title, detected_total_amount, currency, created_at, document_date, user_description, payment_status, entitlement_source, case_documents(original_filename)"
      )
      .eq("pet_id", id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("pet_reminders")
      .select("id, title, due_date, notes, completed_at")
      .eq("pet_id", id)
      .eq("user_id", user.id)
      .order("due_date", { ascending: true }),
    supabase
      .from("pet_weight_entries")
      .select("id, weight_kg, recorded_at, notes")
      .eq("pet_id", id)
      .eq("user_id", user.id)
      .order("recorded_at", { ascending: false })
      .limit(20),
  ]);

  if (!pet || pet.archived_at) notFound();

  const caseIds = (cases ?? []).map((caseRow) => caseRow.id);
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

  let photoUrl: string | null = null;
  if (pet.photo_path) {
    const { data } = await supabase.storage.from("pet-photos").createSignedUrl(pet.photo_path, 60 * 60);
    photoUrl = data?.signedUrl ?? null;
  }

  const upcomingReminders = (reminders ?? []).filter((reminder) => !reminder.completed_at);
  const completedReminders = (reminders ?? []).filter((reminder) => reminder.completed_at);
  const latestWeight = weights?.[0] ? Number(weights[0].weight_kg) : pet.weight_kg ? Number(pet.weight_kg) : null;
  const previousWeight = weights?.[1] ? Number(weights[1].weight_kg) : null;
  const weightDelta = latestWeight !== null && previousWeight !== null ? latestWeight - previousWeight : null;
  const petInitial = pet.name.trim().charAt(0).toUpperCase();

  return (
    <main lang="en" className="min-h-screen bg-[#f4f7f4] px-5 py-8 text-[#173b35] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/en/account" className="text-sm font-extrabold text-[#45665f] hover:text-[#0c5b50]">
            ← All my pets
          </Link>
          <Link
            href={`/en/analyze?pet_id=${pet.id}`}
            className="rounded-full bg-[#0c5b50] px-5 py-3 text-sm font-extrabold text-white shadow-[0_10px_28px_rgba(12,91,80,0.2)] hover:bg-[#084d44]"
          >
            Add a document
          </Link>
        </div>

        <section className="mt-6 overflow-hidden rounded-[30px] bg-[#123f38] text-white shadow-[0_24px_70px_rgba(18,63,56,0.18)]">
          <div className="grid gap-7 px-6 py-8 sm:px-9 lg:grid-cols-[auto_1fr_auto] lg:items-center">
            <div
              role="img"
              aria-label={`Photo of ${pet.name}`}
              className="flex h-28 w-28 items-center justify-center rounded-[30px] border border-white/15 bg-white/10 bg-cover bg-center text-4xl font-extrabold text-white shadow-lg sm:h-36 sm:w-36"
              style={photoUrl ? { backgroundImage: `url(${photoUrl})` } : undefined}
            >
              {!photoUrl && petInitial}
            </div>
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-extrabold text-[#d5e4e0]">
                  {pet.species === "chien" ? "Dog" : pet.species === "chat" ? "Cat" : "Other pet"}
                </span>
                {pet.breed && <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-extrabold text-[#d5e4e0]">{pet.breed}</span>}
              </div>
              <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-0.05em] sm:text-6xl">{pet.name}</h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-[#c4d7d2]">
                All estimates, invoices and reports are saved here in chronological order.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 lg:grid-cols-1 xl:grid-cols-3">
              <div className="rounded-2xl bg-white/10 px-4 py-3">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a9c9c1]">Documents</p>
                <p className="mt-1 text-2xl font-extrabold">{cases?.length ?? 0}</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-3">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a9c9c1]">Weight</p>
                <p className="mt-1 text-2xl font-extrabold">{latestWeight ? `${latestWeight} kg` : "—"}</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-3">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a9c9c1]">Reminders</p>
                <p className="mt-1 text-2xl font-extrabold">{upcomingReminders.length}</p>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)] lg:items-start">
          <div className="space-y-7">
            <section className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.06)] sm:p-8">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5d8179]">Document timeline</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.04em] text-[#123f38]">Documents, from newest to oldest.</h2>
              <p className="mt-3 text-sm leading-6 text-[#6c837d]">Each upload is kept with its date, title, amount and access status.</p>

              {!cases?.length ? (
                <div className="mt-6 rounded-2xl border border-dashed border-[#cbded7] bg-[#f7faf9] px-5 py-8 text-center">
                  <p className="text-sm font-bold text-[#526f68]">No documents in this record.</p>
                  <Link href={`/en/analyze?pet_id=${pet.id}`} className="mt-4 inline-flex rounded-full bg-[#0c5b50] px-4 py-2.5 text-sm font-extrabold text-white">
                    Analyse the first document
                  </Link>
                </div>
              ) : (
                <div className="mt-7 space-y-5">
                  {cases.map((caseRow, index) => {
                    const documents = caseRow.case_documents as unknown as Array<{ original_filename: string }> | null;
                    const amount = formatMoney(caseRow.detected_total_amount, caseRow.currency || "EUR");
                    const token = tokenByCase.get(caseRow.id);
                    const paid = caseRow.payment_status === "succeeded";
                    const fallbackTitle = caseRow.document_type === "facture" ? "Veterinary invoice" : "Veterinary estimate";
                    return (
                      <article key={caseRow.id} className="relative pl-8">
                        {index < cases.length - 1 && <div className="absolute left-[10px] top-7 h-[calc(100%+20px)] w-px bg-[#d6e4df]" />}
                        <span className={`absolute left-0 top-3 h-5 w-5 rounded-full border-4 border-white shadow ${paid ? "bg-[#0c6a5d]" : "bg-[#8ca19c]"}`} />
                        <div className="rounded-[22px] border border-[#dce7e2] bg-[#fbfcfc] p-5 transition hover:border-[#9dc7ba] hover:bg-white">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0">
                              <p className="text-lg font-extrabold leading-6 text-[#204f47]">{caseRow.document_title || fallbackTitle}</p>
                              <p className="mt-1.5 text-xs text-[#78908a]">
                                {formatDate(caseRow.document_date || caseRow.created_at)}
                                {documents?.[0]?.original_filename ? ` · ${documents[0].original_filename}` : ""}
                              </p>
                            </div>
                            <div className="text-right">
                              {amount && <p className="text-base font-extrabold text-[#123f38]">{amount}</p>}
                              <span className={`mt-1 inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold ${paid ? "bg-[#dff0ea] text-[#28695e]" : "bg-[#edf1ef] text-[#617771]"}`}>
                                {paid ? "Full analysis purchased" : STATUS_LABELS[caseRow.status] ?? caseRow.status}
                              </span>
                            </div>
                          </div>
                          {caseRow.user_description && <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#647d77]">{caseRow.user_description}</p>}
                          <div className="mt-4 flex flex-wrap gap-2.5">
                            {token && (
                              <Link href={`/apercu/${token}`} className="rounded-full bg-[#0c5b50] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#084d44]">
                                {paid ? "Open full analysis" : "View preview"}
                              </Link>
                            )}
                            {paid && token && (
                              <a href={`/api/public/report/${token}`} className="rounded-full border border-[#bcd3cc] bg-white px-4 py-2.5 text-xs font-extrabold text-[#315f57] hover:bg-[#f1f7f4]">
                                Download PDF
                              </a>
                            )}
                            <Link href={`/dashboard/dossiers/${caseRow.id}`} className="rounded-full border border-[#d6e2de] px-4 py-2.5 text-xs font-extrabold text-[#5a746d] hover:bg-white">
                              View case
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.06)] sm:p-8">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5d8179]">Saved information</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.04em] text-[#123f38]">A clear view of your pet's information.</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <InfoBlock label="Birth" value={pet.birth_date ? formatDate(pet.birth_date) : pet.approximate_age} />
                <InfoBlock label="Sex" value={pet.sex === "male" ? "Male" : pet.sex === "femelle" ? "Female" : null} />
                <InfoBlock label="Identification" value={pet.identification_number} />
                <InfoBlock label="Neutered / spayed" value={pet.sterilized === true ? "Yes" : pet.sterilized === false ? "No" : null} />
                <InfoBlock label="Allergies" value={pet.allergies} />
                <InfoBlock label="Conditions / medical history" value={pet.chronic_conditions} />
                <InfoBlock label="Current treatments" value={pet.current_treatments} />
                <InfoBlock label="Diet" value={pet.diet_notes} />
                <InfoBlock label="Behaviour" value={pet.behavior_notes} />
                <InfoBlock label="Usual vet practice" value={[pet.veterinarian_name, pet.veterinarian_phone].filter(Boolean).join(" · ")} />
                <InfoBlock label="Insurance" value={[pet.insurance_provider, pet.insurance_contract].filter(Boolean).join(" · ")} />
                <InfoBlock label="Notes" value={pet.general_notes} />
              </div>
            </section>

            <details className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.06)] sm:p-8">
              <summary className="cursor-pointer list-none">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5d8179]">Edit pet record</p>
                <div className="mt-2 flex items-center justify-between gap-4">
                  <h2 className="font-serif text-3xl font-semibold tracking-[-0.04em] text-[#123f38]">Photo and information for {pet.name}</h2>
                  <span className="rounded-full bg-[#edf6f2] px-3 py-1.5 text-xs font-extrabold text-[#397268]">Open</span>
                </div>
              </summary>
              <div className="mt-7">
                <PetForm pet={pet} photoUrl={photoUrl} action={updatePetAction} submitLabel="Save changes" />
              </div>
            </details>
          </div>

          <aside className="space-y-7 lg:sticky lg:top-16">
            <section className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.08)]">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5d8179]">Weight tracking</p>
              <div className="mt-3">
                <p className="font-serif text-4xl font-semibold tracking-[-0.045em] text-[#123f38]">{latestWeight ? `${latestWeight} kg` : "—"}</p>
                {weightDelta !== null && (
                  <p className={`mt-1 text-xs font-bold ${weightDelta > 0 ? "text-[#a56247]" : weightDelta < 0 ? "text-[#397268]" : "text-[#78908a]"}`}>
                    {weightDelta > 0 ? "+" : ""}{weightDelta.toFixed(2)} kg since the previous measurement
                  </p>
                )}
              </div>
              <form action={addWeightAction} className="mt-5 space-y-3 rounded-2xl bg-[#f5f8f7] p-4">
                <input type="hidden" name="pet_id" value={pet.id} /><input type="hidden" name="locale" value="en" />
                <div className="grid grid-cols-2 gap-3">
                  <input required type="number" min="0.1" max="299" step="0.01" name="weight_kg" placeholder="Weight in kg" className="rounded-xl border border-[#ccdcd6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#65a391]" />
                  <input required type="date" name="recorded_at" defaultValue={new Date().toISOString().slice(0, 10)} className="rounded-xl border border-[#ccdcd6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#65a391]" />
                </div>
                <input name="notes" placeholder="Optional note" className="w-full rounded-xl border border-[#ccdcd6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#65a391]" />
                <button className="w-full rounded-full bg-[#123f38] px-4 py-2.5 text-sm font-extrabold text-white">Add measurement</button>
              </form>
              {weights?.length ? (
                <div className="mt-5 space-y-2">
                  {weights.slice(0, 6).map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between rounded-xl border border-[#e1eae7] px-3 py-2.5 text-sm">
                      <span className="text-[#6c837d]">{formatDate(entry.recorded_at)}</span>
                      <strong className="text-[#315f57]">{Number(entry.weight_kg)} kg</strong>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>

            <section className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.08)]">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5d8179]">Reminders</p>
              <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.035em] text-[#123f38]">Upcoming important dates.</h2>
              <form action={addReminderAction} className="mt-5 space-y-3 rounded-2xl bg-[#f5f8f7] p-4">
                <input type="hidden" name="pet_id" value={pet.id} /><input type="hidden" name="locale" value="en" />
                <input required name="title" maxLength={180} placeholder="e.g. post-operative check" className="w-full rounded-xl border border-[#ccdcd6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#65a391]" />
                <input required type="date" name="due_date" className="w-full rounded-xl border border-[#ccdcd6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#65a391]" />
                <textarea name="notes" rows={2} placeholder="Optional detail" className="w-full resize-none rounded-xl border border-[#ccdcd6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#65a391]" />
                <button className="w-full rounded-full bg-[#123f38] px-4 py-2.5 text-sm font-extrabold text-white">Create reminder</button>
              </form>
              <div className="mt-5 space-y-3">
                {upcomingReminders.length ? upcomingReminders.map((reminder) => (
                  <div key={reminder.id} className="rounded-2xl border border-[#dce7e2] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-extrabold text-[#315f57]">{reminder.title}</p>
                        <p className="mt-1 text-xs font-bold text-[#78908a]">{formatDate(reminder.due_date)}</p>
                      </div>
                      <form action={completeReminderAction}>
                        <input type="hidden" name="pet_id" value={pet.id} /><input type="hidden" name="locale" value="en" />
                        <input type="hidden" name="reminder_id" value={reminder.id} />
                        <button className="rounded-full bg-[#e8f3ef] px-3 py-1.5 text-[11px] font-extrabold text-[#397268]">Done</button>
                      </form>
                    </div>
                    {reminder.notes && <p className="mt-2 text-xs leading-5 text-[#6c837d]">{reminder.notes}</p>}
                  </div>
                )) : <p className="text-sm text-[#78908a]">No upcoming reminders.</p>}
              </div>
              {completedReminders.length > 0 && (
                <p className="mt-4 text-xs font-semibold text-[#8a9e99]">{completedReminders.length} completed reminder{completedReminders.length !== 1 ? "s" : ""}</p>
              )}
            </section>

            <form action={archivePetAction} className="rounded-2xl border border-[#ecd8d1] bg-[#fff8f5] p-4">
              <input type="hidden" name="pet_id" value={pet.id} /><input type="hidden" name="locale" value="en" />
              <p className="text-xs leading-5 text-[#805a4c]">Archiving hides the pet record without deleting its documents.</p>
              <button className="mt-3 text-xs font-extrabold text-[#9b4f38]">Archive this record</button>
            </form>
          </aside>
        </div>
      </div>
    </main>
  );
}
