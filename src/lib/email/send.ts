import "server-only";
import { createElement } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { documentReceivedEmail } from "@/emails/DocumentReceivedEmail";
import { feedbackRequestEmail } from "@/emails/FeedbackRequestEmail";
import { needsInformationEmail } from "@/emails/NeedsInformationEmail";
import { paymentConfirmedEmail } from "@/emails/PaymentConfirmedEmail";
import { paymentFailedEmail } from "@/emails/PaymentFailedEmail";
import { previewReadyEmail } from "@/emails/PreviewReadyEmail";
import { reportReadyEmail } from "@/emails/ReportReadyEmail";
import { subscriptionActivatedEmail } from "@/emails/SubscriptionActivatedEmail";
import { subscriptionCanceledEmail } from "@/emails/SubscriptionCanceledEmail";
import { dataDeletionConfirmedEmail } from "@/emails/DataDeletionConfirmedEmail";
import { magicLinkEmail } from "@/emails/MagicLinkEmail";
import { welcomeEmail } from "@/emails/WelcomeEmail";
import { appUrl } from "@/emails/utils";
import { sendEmail } from "./resend";


async function recipientLocale(to: string): Promise<"fr" | "en"> {
  try {
    const db = createAdminClient();
    const { data: profile } = await db.from("profiles").select("id").eq("email",to.trim().toLowerCase()).maybeSingle();
    if (!profile) return "fr";
    const { data: event } = await db.from("analytics_events").select("metadata").eq("user_id",profile.id).eq("event_name","public_preview_created").order("created_at",{ascending:false}).limit(1).maybeSingle();
    return event?.metadata?.locale === "en" ? "en" : "fr";
  } catch { return "fr"; }
}
function englishEmail(to:string,subject:string,body:string,url?:string) {
  return sendEmail({to,subject,text: body + (url ? "\n"+url : ""),react:createElement("div",null,createElement("h1",null,subject),createElement("p",null,body),url ? createElement("a",{href:url},"Open your private account") : null)});
}
const englishAccount = () => appUrl()+"/en/account";

export async function sendDocumentReceivedEmail(to: string, petName: string) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"Veterinary document received",`We received your document for ${petName}.`,englishAccount());
  return sendEmail({ to, ...documentReceivedEmail({ petName }) });
}

export function sendPreviewReadyEmail(to: string, petName: string, previewUrl: string, locale: "fr" | "en" = "fr") {
  if (locale === "en") {
    const subject = "Your veterinary document preview is ready";
    const text = `Hello, the preview for ${petName} is ready. Open your private preview: ${previewUrl}. DevisVéto explains the document, not medical needs or prices.`;
    return sendEmail({to,subject,text,react:createElement("div",null,createElement("h1",null,subject),createElement("p",null,`Your preview for ${petName} is ready.`),createElement("a",{href:previewUrl},"Open your private preview"),createElement("p",null,"DevisVéto explains documents and does not provide veterinary advice."))});
  }
  return sendEmail({ to, ...previewReadyEmail({ petName, previewUrl }) });
}

export async function sendPaymentConfirmedEmail(
  to: string,
  petName: string,
  details?: {
    amountCents?: number | null;
    currency?: string | null;
    productLabel?: string | null;
    paidAt?: string | Date | null;
  }
) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"Payment confirmed",`Your payment for ${petName} is confirmed.${typeof details?.amountCents === "number" ? " Amount: "+(details.amountCents/100).toFixed(2)+" "+(details.currency ?? "EUR").toUpperCase()+"." : ""}`,englishAccount());
  return sendEmail({
    to,
    ...paymentConfirmedEmail({
      petName,
      amountCents: details?.amountCents,
      currency: details?.currency,
      productLabel: details?.productLabel,
      paidAt: details?.paidAt,
      dashboardUrl: `${appUrl()}/dashboard`,
    }),
  });
}

export async function sendNeedsInformationEmail(to: string, petName: string) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"Additional information needed",`Please check your account for the information needed for ${petName}.`,englishAccount());
  return sendEmail({
    to,
    ...needsInformationEmail({ petName, dashboardUrl: `${appUrl()}/dashboard` }),
  });
}

export async function sendReportReadyEmail(to: string, petName: string, reportUrl: string) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"Your veterinary report is ready",`The analysis for ${petName} is ready.`,reportUrl);
  return sendEmail({ to, ...reportReadyEmail({ petName, reportUrl }) });
}

export async function sendFeedbackRequestEmail(to: string, petName: string) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"How was your analysis?",`We would welcome feedback about your report for ${petName}.`,englishAccount());
  return sendEmail({ to, ...feedbackRequestEmail({ petName }) });
}

export function sendDataDeletionConfirmedEmail(to: string, locale: "fr" | "en" = "fr") {
  if (locale === "en") return englishEmail(to,"Data deletion confirmation","The document and pet data in your account have been deleted.");
  return sendEmail({ to, ...dataDeletionConfirmedEmail() });
}

export async function sendWelcomeEmail(to: string) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"Welcome to DevisVéto","Use your private account to access your pets and veterinary document analyses.",englishAccount());
  return sendEmail({
    to,
    ...welcomeEmail({ email: to, dashboardUrl: `${appUrl()}/dashboard` }),
  });
}

export function sendMagicLinkEmail(to: string, loginUrl: string, locale: "fr" | "en" = "fr") {
  if (locale === "en") { const subject="Your secure DevisVéto sign-in link"; const text=`Use this link to sign in: ${loginUrl}. If you did not request it, ignore this email.`; return sendEmail({to,subject,text,react:createElement("div",null,createElement("h1",null,subject),createElement("p",null,"Use this private link to access your account."),createElement("a",{href:loginUrl},"Sign in securely"),createElement("p",null,"If you did not request this link, ignore this email."))}); }
  return sendEmail({ to, ...magicLinkEmail({ loginUrl }) });
}

export async function sendSubscriptionActivatedEmail(
  to: string,
  details?: {
    planLabel?: string | null;
    startedAt?: string | Date | null;
    nextBillingAt?: string | Date | null;
  }
) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"Subscription activated","Your DevisVéto subscription is active. View your plan and billing details in your account.",englishAccount());
  return sendEmail({
    to,
    ...subscriptionActivatedEmail({
      planLabel: details?.planLabel,
      startedAt: details?.startedAt,
      nextBillingAt: details?.nextBillingAt,
      dashboardUrl: `${appUrl()}/dashboard`,
    }),
  });
}

export async function sendPaymentFailedEmail(to: string) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"Payment unsuccessful","Please review your payment details in your account.",englishAccount());
  return sendEmail({
    to,
    ...paymentFailedEmail({ billingPortalUrl: `${appUrl()}/dashboard` }),
  });
}

export async function sendSubscriptionCanceledEmail(
  to: string,
  details?: {
    accessEndsAt?: string | Date | null;
  }
) {
  if (await recipientLocale(to) === "en") return englishEmail(to,"Subscription canceled","Your subscription has been canceled. Check your account for the remaining access period.",englishAccount());
  return sendEmail({
    to,
    ...subscriptionCanceledEmail({
      accessEndsAt: details?.accessEndsAt,
      dashboardUrl: `${appUrl()}/dashboard`,
    }),
  });
}
