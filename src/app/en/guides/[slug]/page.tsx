import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { englishGuides, englishGuideBySlug, englishGroups, englishGroupNotes } from "@/lib/seo/english-guides";
import { EnglishNav, EnglishFooter } from "@/components/english-nav";
import { JsonLd } from "@/components/seo/json-ld";
const site=process.env.NEXT_PUBLIC_APP_URL ?? "https://www.devisveto.fr";
type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return englishGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const g=englishGuideBySlug.get((await params).slug);if(!g)return {};
 const url="/en/guides/"+g.slug;
 const description=g.body.split(/(?<=\.)\s/)[0].slice(0,158);
 return {title:g.title,description,alternates:{canonical:url,languages:{en:url,fr:"/guides/"+g.frSlug,"x-default":"/guides/"+g.frSlug}},openGraph:{type:"article",locale:"en_GB",title:g.title,description,url},twitter:{card:"summary",title:g.title,description}};
}
export default async function EnglishGuidePage({params}:Props){
 const g=englishGuideBySlug.get((await params).slug);if(!g)notFound();
 const group=englishGroups[g.group],notes=englishGroupNotes[g.group];
 const peers=englishGuides.filter(x=>x.group===g.group&&x.slug!==g.slug);
 const index=englishGuides.filter(x=>x.group===g.group).findIndex(x=>x.slug===g.slug);
 const related=Array.from({length:Math.min(4,peers.length)},(_,i)=>peers[(index+i)%peers.length]);
 const url=site+"/en/guides/"+g.slug;
 return <main lang="en" className="min-h-screen bg-[#f4f7f4] text-[#173b35]"><JsonLd data={[{"@context":"https://schema.org","@type":"Article",headline:g.title,description:g.body,inLanguage:"en",datePublished:"2026-12-09",dateModified:"2026-12-09",mainEntityOfPage:url,author:{"@type":"Organization",name:"DevisVéto",url:site},publisher:{"@type":"Organization",name:"DevisVéto",url:site}},{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"Home",item:site+"/en"},{"@type":"ListItem",position:2,name:"Guides",item:site+"/en/guides"},{"@type":"ListItem",position:3,name:g.title,item:url}]}]}/><EnglishNav/><div className="mx-auto max-w-7xl px-5 py-12"><nav className="mb-6 text-sm text-[#58756e]"><Link href="/en">Home</Link> / <Link href="/en/guides">Guides</Link> / {group} <Link href={"/guides/"+g.frSlug} className="ml-3 font-semibold underline">Lire en français</Link></nav><div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]"><article className="space-y-6"><header className="rounded-[30px] bg-white p-8 sm:p-10"><p className="text-xs font-bold uppercase tracking-wider text-[#397268]">{group}</p><h1 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">{g.title}</h1><p className="mt-6 text-lg leading-8 text-[#58756e]">{g.body}</p></header><section className="rounded-[28px] bg-white p-8"><h2 className="font-serif text-3xl">{notes.heading}</h2><p className="mt-5 leading-8 text-[#58756e]">{notes.text}</p></section><section className="rounded-[28px] bg-[#123f38] p-8 text-white"><h2 className="font-serif text-3xl">Questions to ask your veterinary practice</h2><ul className="mt-5 list-disc space-y-3 pl-5 text-[#e5f0ed]">{notes.questions.map(q=><li key={q}>{q}</li>)}</ul></section><section className="rounded-[28px] bg-white p-8"><h2 className="font-serif text-3xl">Use the original document</h2><p className="mt-5 leading-8 text-[#58756e]">Keep the original estimate, invoice and any related communications. DevisVéto helps explain the document's wording and prepare factual questions. It does not diagnose illness, judge fees or recommend accepting or rejecting treatment. Currency, tax, insurance and legal rules vary by location. Contact your veterinarian directly if your pet needs care.</p><Link href="/en/analyze" className="mt-6 inline-block rounded-full bg-[#0c5b50] px-6 py-3 font-semibold text-white">Get a free document preview</Link></section></article><aside className="space-y-4"><div className="rounded-[24px] bg-white p-6"><h2 className="text-lg font-bold">Related guides</h2><ul className="mt-4 space-y-4">{related.map(x=><li key={x.slug}><Link className="font-semibold text-[#0c5b50] hover:underline" href={"/en/guides/"+x.slug}>{x.title}</Link></li>)}</ul><Link href="/en/guides" className="mt-5 block text-sm font-semibold underline">Browse all guides</Link></div></aside></div></div><EnglishFooter/></main>
}