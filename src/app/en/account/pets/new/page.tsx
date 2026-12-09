import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createPetAction } from "@/app/dashboard/animaux/actions";
import { PetForm } from "../pet-form";

export const metadata = {
  title: "Add a pet", robots:{index:false,follow:false},
};

export default async function NewPetPage() {
  try {
    await requireUser();
  } catch {
    redirect("/en/login");
  }

  return (
    <main lang="en" className="min-h-screen bg-[#f4f7f4] px-5 py-8 text-[#173b35] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <Link href="/en/account" className="text-sm font-semibold text-[#45665f] hover:text-[#0c5b50]">
          ← Back to my account
        </Link>
        <div className="mt-6 rounded-[28px] bg-[#123f38] px-6 py-7 text-white shadow-[0_22px_60px_rgba(18,63,56,0.16)] sm:px-9 sm:py-8">
          <p className="text-xs font-semibold uppercase text-[#9fcfc1]">Add a pet</p>
          <h1 className="mt-3 max-w-2xl font-serif text-4xl sm:text-5xl">
            Add your pet to your account.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#c4d7d2]">
            To start, we only need the name and species. You can complete the rest later.
          </p>
          <div className="mt-5 inline-flex rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-[#d9e8e4]">
            This information organises documents and records. It is not used to diagnose illness.
          </div>
        </div>

        <div className="mt-7">
          <PetForm action={createPetAction} submitLabel="Add my pet" />
        </div>
      </div>
    </main>
  );
}
