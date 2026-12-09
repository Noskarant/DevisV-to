import type { Metadata } from "next";
import Link from "next/link";
import { englishGroups, englishGuides } from "@/lib/seo/english-guides";
import { EnglishNav, EnglishFooter } from "@/components/english-nav";
export const metadata: Metadata = {
 title:"Veterinary estimates and invoices: practical guides",
 description:"Understand veterinary charges, lab tests, surgery estimates, insurance and invoices in clear English.",
 alternates:{canonical:"/en/guides",languages:{fr:"/guides",en:"/en/guides","x-default":"/guides"}},
 openGraph:{locale:"en_GB",title:"Veterinary estimates and invoices: practical guides",url:"/en/guides"}
};
export default function EnglishGuidesPage(){
 return <main lang="en" className="min-h-screen bg-[#f4f7f4] text-[#173b35]"><EnglishNav/><section className="mx-auto max-w-7xl px-5 py-14"><h1 className="max-w-3xl font-serif text-5xl text-[#123f38]">Understand your veterinary estimate or invoice.</h1><p className="mt-5 max-w-3xl text-lg leading-8 text-[#58756e]">Browse {englishGuides.length} guides explaining document terminology, billing units and useful questions to ask your vet. No diagnosis or price judgement.</p><nav aria-label="Guide categories" className="my-9 flex flex-wrap gap-3">{englishGroups.map((g,i)=><a key={g} href={`#group-${i}`} className="rounded-full border border-[#cddfd8] bg-white px-4 py-2 text-sm font-semibold">{g}</a>)}</nav>{englishGroups.map((group,i)=><section key={group} id={`group-${i}`} className="mb-12 scroll-mt-24"><h2 className="mb-5 font-serif text-3xl">{group}</h2><ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{englishGuides.filter(g=>g.group===i).map(g=><li key={g.slug} className="rounded-2xl border border-[#dce7e2] bg-white p-5"><Link href={`/en/guides/${g.slug}`} className="font-bold text-[#0c5b50] hover:underline">{g.title}</Link><p className="mt-2 line-clamp-3 text-sm leading-6 text-[#58756e]">{g.body}</p></li>)}</ul></section>)}</section><EnglishFooter/></main>
}