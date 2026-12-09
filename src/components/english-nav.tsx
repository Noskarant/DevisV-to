import Link from "next/link";
export function EnglishNav() {
 return <header className="border-b border-[#dce7e2] bg-white"><nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5"><Link href="/en" className="text-xl font-extrabold text-[#0c5b50]">DevisVéto</Link><div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-[#315f57]"><Link href="/en/guides">Guides</Link><Link href="/en/analyze" className="rounded-full bg-[#0c5b50] px-4 py-2 text-white">Free preview</Link><Link href="/en/login">My account</Link></div></nav></header>;
}
export function EnglishFooter() {
 return <footer className="border-t border-[#dce7e2] bg-white px-5 py-8"><div className="mx-auto flex max-w-6xl flex-wrap gap-5 text-sm text-[#58756e]"><Link href="/en">DevisVéto</Link><Link href="/en/guides">All guides</Link><Link href="/en/privacy">Privacy</Link><Link href="/en/about">Service scope</Link><Link href="/en/terms">Terms</Link><Link href="/">Français</Link></div></footer>;
}
