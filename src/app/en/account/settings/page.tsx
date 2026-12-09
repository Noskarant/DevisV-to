import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { deleteMyDataAction } from "@/app/dashboard/parametres/actions";

function CheckIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 20 20" fill="none">
      <path d="m4.5 10.5 3.2 3.1 7.8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const metadata={title:"Account settings",robots:{index:false,follow:false}};
export default async function ParametresPage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/en/login");
  }

  return (
    <main lang="en" className="min-h-screen bg-[#f4f7f4] px-5 py-8 text-[#173b35] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/en/account" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0c5b50] text-lg font-black text-white">DV</span>
            <div>
              <p className="text-lg font-extrabold tracking-[-0.035em] text-[#123f38]">DevisVéto</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#78908a]">Settings</p>
            </div>
          </Link>
          <Link href="/en/account" className="rounded-full border border-[#cddbd6] bg-white px-4 py-2.5 text-sm font-extrabold text-[#45665f] hover:bg-[#f1f6f4]">
            Back to my account
          </Link>
        </header>

        <section className="mt-8 rounded-[30px] bg-[#123f38] px-6 py-8 text-white shadow-[0_24px_70px_rgba(18,63,56,0.18)] sm:px-9 sm:py-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#9fcfc1]">Privacy and control</p>
          <h1 className="mt-3 max-w-2xl font-serif text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">
            Your data remains under your control.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#c4d7d2]">
            Review the information in your account and decide what to keep.
          </p>
        </section>

        <div className="mt-7 grid gap-6 lg:grid-cols-2">
          <section className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.06)]">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#5d8179]">Your access</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.035em] text-[#123f38]">Sign-in email</h2>
            <div className="mt-5 rounded-2xl bg-[#f3f7f5] px-4 py-3 text-sm font-extrabold text-[#315f57]">
              {user.email || "Email not available"}
            </div>
            <p className="mt-3 text-xs leading-5 text-[#78908a]">A secure link is sent to this address when you sign in.</p>
          </section>

          <section className="rounded-[26px] border border-[#dce7e2] bg-white p-6 shadow-[0_14px_40px_rgba(31,78,67,0.06)]">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#5d8179]">What you can find here</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.035em] text-[#123f38]">A private record for every pet</h2>
            <div className="mt-5 space-y-3 text-sm font-semibold text-[#526f68]">
              {["Information and measurements you enter", "Associated documents and reports", "Reminders and history"].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e7f3ee] text-[#0c5b50]"><CheckIcon /></span>
                  {item}
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-7 rounded-[26px] border border-[#f0c9bc] bg-[#fff8f5] p-6 shadow-[0_14px_40px_rgba(120,67,49,0.05)] sm:p-7">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#a35f49]">Permanent deletion</p>
          <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.035em] text-[#713c2e]">Delete my DevisVéto data</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#855b4f]">
            This action permanently deletes your pet records, their information, documents and reports. It cannot be undone.
          </p>
          <form action={deleteMyDataAction} className="mt-5">
            <label className="flex max-w-2xl items-start gap-3 rounded-2xl border border-[#efd2c8] bg-white/70 px-4 py-3.5 text-sm leading-6 text-[#744c40]">
              <input type="hidden" name="locale" value="en" /><input type="checkbox" required className="mt-1 h-4 w-4 accent-[#b94b35]" />
              <span>I understand that the data in my account will be permanently deleted.</span>
            </label>
            <button
              type="submit"
              className="mt-4 rounded-full bg-[#b94b35] px-5 py-3 text-sm font-extrabold text-white shadow-[0_10px_25px_rgba(185,75,53,0.18)] hover:bg-[#9f3f2d]"
            >
              Delete my account data
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
