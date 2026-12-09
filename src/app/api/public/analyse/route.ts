import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { findOrCreateProfileByEmail, findProfileByEmail } from "@/lib/public-preview/data";
import { generatePreview } from "@/lib/public-preview/generate";
import { sendPreviewReadyEmail } from "@/lib/email/send";

export const maxDuration = 60;

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const REVISION_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/heic",
]);

const inputSchema = z.object({
  email: z.string().trim().email("Adresse email invalide.").max(254),
  pet_id: z.string().uuid().optional().or(z.literal("")).transform((value) => value || null),
  pet_name: z.string().trim().min(1, "Indiquez le prénom de votre animal.").max(80),
  species: z.enum(["chien", "chat", "autre"]),
  document_type: z.enum(["devis", "facture"]),
  emergency_context: z.enum(["true", "false"]).transform((value) => value === "true"),
  user_description: z.string().trim().max(1500).optional().default(""),
  primary_question: z.string().trim().max(500).optional().default(""),
  consent_data_processing: z.literal("true", {
    error: "Le consentement au traitement du document est obligatoire.",
  }),
  consent_anonymized_statistics: z.enum(["true", "false"]).transform((value) => value === "true"),
  consent_anonymized_content: z.enum(["true", "false"]).transform((value) => value === "true"),
});

function safeExtension(filename: string) {
  const extension = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  return extension || "bin";
}

function readableFilename(filename: string) {
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function documentTitle(documentType: "devis" | "facture", intervention: string | null | undefined, filename: string, locale: "fr" | "en" = "fr") {
  const prefix = locale === "en" ? (documentType === "facture" ? "Invoice" : "Estimate") : (documentType === "facture" ? "Facture" : "Devis");
  const subject = intervention?.trim() || readableFilename(filename) || (locale === "en" ? "Veterinary document" : "Document vétérinaire");
  return `${prefix} · ${subject}`.slice(0, 180);
}

function isRevisionEligible(previousCase: {
  payment_status: string | null;
  access_granted_at: string | null;
  created_at: string;
  entitlement_source: string | null;
} | null) {
  if (!previousCase || previousCase.payment_status !== "succeeded") return false;
  if (previousCase.entitlement_source === "revision_comparison") return false;
  const referenceDate = new Date(previousCase.access_granted_at || previousCase.created_at).getTime();
  return Number.isFinite(referenceDate) && Date.now() - referenceDate <= REVISION_WINDOW_MS;
}

export async function POST(request: Request) {
  let locale: "fr" | "en" = "fr";
  const tr = (fr: string, en: string) => locale === "en" ? en : fr;
  let cleanup: { caseId: string; storagePath: string } | null = null;
  try {
    let formData: FormData;
    try {
      formData = await request.formData();
      locale = formData.get("locale") === "en" ? "en" : "fr";
    } catch {
      return NextResponse.json({ error: tr("Formulaire invalide.","Invalid form.") }, { status: 400 });
    }
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: tr("Ajoutez un devis ou une facture.","Add a veterinary estimate or invoice.") }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json({ error: tr("Format non pris en charge. Utilisez un PDF, JPG, PNG ou HEIC.","Unsupported format. Use PDF, JPG, PNG or HEIC.") }, { status: 415 });
    }
    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: tr("Le document doit faire moins de 10 Mo.","The document must be under 10 MB.") }, { status: 400 });
    }

    const rawInput = Object.fromEntries(
      [
        "email",
        "pet_id",
        "pet_name",
        "species",
        "document_type",
        "emergency_context",
        "user_description",
        "primary_question",
        "consent_data_processing",
        "consent_anonymized_statistics",
        "consent_anonymized_content",
      ].map((key) => [key, String(formData.get(key) ?? "")])
    );
    const parsed = inputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return NextResponse.json({ error: locale === "en" ? "Please check your email, pet details and required consent." : parsed.error.issues[0]?.message ?? "Informations invalides." }, { status: 400 });
    }

    const input = parsed.data;
    const supabase = createAdminClient();
    const sessionClient = await createClient();
    const {
      data: { user: sessionUser },
    } = await sessionClient.auth.getUser();

    let profile: { id: string; email: string };
    if (sessionUser?.email) {
      const normalizedEmail = sessionUser.email.trim().toLowerCase();
      const { data: ownProfile, error: profileError } = await supabase
        .from("profiles")
        .upsert({ id: sessionUser.id, email: normalizedEmail }, { onConflict: "id" })
        .select("id, email")
        .single();
      if (profileError || !ownProfile) throw new Error(profileError?.message ?? "Profil connecté introuvable.");
      profile = ownProfile;
    } else {
      const existingProfile = await findProfileByEmail(input.email);
      if (existingProfile) {
        return NextResponse.json(
          {
            error:
              tr("Un espace existe déjà pour cette adresse. Connectez-vous avant d'ajouter un document à ce compte.","An account already exists for this email. Please sign in before adding a document."),
          },
          { status: 409 }
        );
      }
      profile = await findOrCreateProfileByEmail(input.email, { allowExisting: false });
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await supabase
      .from("cases")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .gte("created_at", oneHourAgo);
    if ((count ?? 0) >= 5) {
      return NextResponse.json({ error: tr("Trop de demandes ont été envoyées récemment. Réessayez dans une heure.","Too many recent requests. Try again in an hour.") }, { status: 429 });
    }

    let pet: { id: string; name: string; species: "chien" | "chat" | "autre" } | null = null;
    if (input.pet_id) {
      if (!sessionUser || sessionUser.id !== profile.id) {
        return NextResponse.json({ error: tr("Reconnectez-vous pour ajouter ce document à la fiche de cet animal.","Sign in again to add this document to your pet's record.") }, { status: 403 });
      }
      const { data: selectedPet } = await supabase
        .from("pets")
        .select("id, name, species")
        .eq("id", input.pet_id)
        .eq("user_id", profile.id)
        .is("archived_at", null)
        .maybeSingle();
      if (!selectedPet) return NextResponse.json({ error: tr("Fiche animal introuvable.","Pet record not found.") }, { status: 404 });
      pet = selectedPet;
    } else {
      const { data: matchingPets } = await supabase
        .from("pets")
        .select("id, name, species")
        .eq("user_id", profile.id)
        .eq("species", input.species)
        .ilike("name", input.pet_name)
        .is("archived_at", null)
        .limit(1);
      pet = matchingPets?.[0] ?? null;
      if (!pet) {
        const { data: createdPet, error: petError } = await supabase
          .from("pets")
          .insert({ user_id: profile.id, name: input.pet_name, species: input.species, sex: "inconnu" })
          .select("id, name, species")
          .single();
        if (petError || !createdPet) throw new Error(petError?.message ?? "Animal non créé.");
        pet = createdPet;
      }
    }

    const { data: previousCase } = await supabase
      .from("cases")
      .select("id, payment_status, access_granted_at, created_at, entitlement_source")
      .eq("user_id", profile.id)
      .eq("pet_id", pet.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const revisionEligible = isRevisionEligible(previousCase);

    const { data: caseRow, error: caseError } = await supabase
      .from("cases")
      .insert({
        user_id: profile.id,
        pet_id: pet.id,
        case_type: "devis_upload",
        document_type: input.document_type,
        document_title: `${locale === "en" ? (input.document_type === "facture" ? "Invoice" : "Estimate") : (input.document_type === "facture" ? "Facture" : "Devis")} · ${readableFilename(file.name) || pet.name}`.slice(0, 180),
        status: "extraction_pending",
        emergency_context: input.emergency_context,
        user_description: input.user_description || null,
        primary_question: input.primary_question || null,
        comparison_case_id: previousCase?.id ?? null,
        currency: "EUR",
        payment_status: revisionEligible ? "succeeded" : "pending",
        entitlement_source: revisionEligible ? "revision_comparison" : null,
        access_granted_at: revisionEligible ? new Date().toISOString() : null,
        consent_data_processing: true,
        consent_anonymized_statistics: input.consent_anonymized_statistics,
        consent_anonymized_content: input.consent_anonymized_content,
      })
      .select("id")
      .single();
    if (caseError || !caseRow) throw new Error(caseError?.message ?? "Dossier non créé.");

    const buffer = Buffer.from(await file.arrayBuffer());
    const storagePath = `${profile.id}/${caseRow.id}/${crypto.randomUUID()}.${safeExtension(file.name)}`;
    cleanup = { caseId: caseRow.id, storagePath };
    const { error: uploadError } = await supabase.storage
      .from("case-documents")
      .upload(storagePath, buffer, { contentType: file.type, upsert: false });
    if (uploadError) throw new Error(uploadError.message);

    const { error: documentError } = await supabase.from("case_documents").insert({
      case_id: caseRow.id,
      storage_path: storagePath,
      original_filename: file.name,
      mime_type: file.type,
      file_size: file.size,
      extraction_status: "processing",
    });
    if (documentError) throw new Error(documentError.message);

    const preview = await generatePreview({
      fileBuffer: buffer,
      mimeType: file.type,
      filename: file.name,
      petName: pet.name,
      species: pet.species,
      documentType: input.document_type,
      emergencyContext: input.emergency_context,
      userDescription: input.user_description,
      primaryQuestion: input.primary_question,
      locale,
    });

    if (preview.document_readability === "insufficient") {
      await supabase.storage.from("case-documents").remove([storagePath]);
      await supabase.from("cases").delete().eq("id", caseRow.id);
      cleanup = null;
      return NextResponse.json(
        { error: tr("Le document n’est pas assez lisible pour préparer un rapport fiable. Ajoutez le PDF original ou une photo plus nette, prise bien à plat et sans reflet.","The document is not readable enough for a reliable report. Add the original PDF or a clearer, flat photo without glare.") },
        { status: 422 }
      );
    }

    const itemRows = preview.lines.map((line, index) => ({
      case_id: caseRow.id,
      original_label: line.original_label,
      normalized_label: line.original_label,
      category: line.category,
      quantity: line.quantity,
      unit_price: line.unit_price,
      total_price: line.amount,
      explanation: line.explanation,
      confidence_score: line.confidence,
      clarification_needed: line.clarification,
      source_page: line.source_page,
      source_quote: line.source_quote,
      explicit_elements: line.explicit_elements,
      elements_to_confirm: line.elements_to_confirm,
      suggested_question: line.suggested_question,
      reading_status: line.reading_status,
      display_order: index,
    }));
    const { error: itemsError } = await supabase.from("extracted_items").insert(itemRows);
    if (itemsError) throw new Error(itemsError.message);

    const { error: reportError } = await supabase.from("case_reports").insert({
      case_id: caseRow.id,
      summary: preview.summary,
      amount_composition: { categories: preview.categories, intervention: preview.intervention },
      price_variation_factors: preview.variation_factors,
      questions_to_ask: preview.questions,
      priority_questions: preview.priority_questions,
      generated_email_subject: preview.email_subject,
      generated_email_body: preview.email_body,
      document_checks: preview.document_checks,
      document_readability: preview.document_readability,
      source_page_count: preview.page_count,
      limitations: preview.warnings.join("\n"),
      ai_raw_output: preview,
      version: 1,
    });
    if (reportError) throw new Error(reportError.message);

    await supabase
      .from("case_documents")
      .update({ extraction_status: "done", page_count: preview.page_count })
      .eq("case_id", caseRow.id);
    await supabase
      .from("cases")
      .update({
        status: "extracted",
        document_title: documentTitle(input.document_type, preview.intervention, file.name, locale),
        detected_total_amount: preview.total_amount,
        currency: preview.currency,
      })
      .eq("id", caseRow.id);

    const token = crypto.randomUUID();
    const { error: eventError } = await supabase.from("analytics_events").insert({
      user_id: profile.id,
      case_id: caseRow.id,
      event_name: "public_preview_created",
      metadata: {
        token,
        locale,
        source: input.pet_id ? "pet_record" : "public_funnel",
        filename: file.name,
        revision_comparison: revisionEligible,
        compared_case_id: previousCase?.id ?? null,
      },
    });
    if (eventError) throw new Error(eventError.message);

    cleanup = null;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
    await sendPreviewReadyEmail(profile.email, pet.name, `${appUrl}/apercu/${token}`, locale);
    return NextResponse.json({ url: `/apercu/${token}`, revisionIncluded: revisionEligible });
  } catch (error) {
    if (error instanceof Error && error.message === "ACCOUNT_REQUIRES_LOGIN") {
      return NextResponse.json(
        {
          error:
            tr("Un espace existe déjà pour cette adresse. Connectez-vous avant d'ajouter un document à ce compte.","An account already exists for this email. Please sign in before adding a document."),
        },
        { status: 409 }
      );
    }
    if (error instanceof Error && error.message === "PIPELINE_DEEPSEEK_FAILED") {
      console.error("[PUBLIC_ANALYSE]", error.message);
      if (cleanup) {
        const supabase = createAdminClient();
        await supabase.storage.from("case-documents").remove([cleanup.storagePath]);
        await supabase.from("cases").delete().eq("id", cleanup.caseId);
      }
      return NextResponse.json(
        {
          error:
            tr("L'analyse IA détaillée n'a pas pu être finalisée. Aucun rapport générique n'a été créé ; réessayez dans quelques instants.","The detailed AI analysis could not be completed. No generic report was created; please try again shortly."),
        },
        { status: 502 }
      );
    }
    console.error("[PUBLIC_ANALYSE]", error instanceof Error ? error.message : "unknown");
    if (cleanup) {
      const supabase = createAdminClient();
      await supabase.storage.from("case-documents").remove([cleanup.storagePath]);
      await supabase.from("cases").delete().eq("id", cleanup.caseId);
    }
    return NextResponse.json({ error: tr("Nous n’avons pas pu préparer l’aperçu. Vérifiez le document puis réessayez.","We could not prepare the preview. Check the document and try again.") }, { status: 500 });
  }
}
