import type { Metadata } from "next";
import { LoginForm } from "@/app/connexion/login-form";
import { EnglishNav,EnglishFooter } from "@/components/english-nav";
export const metadata:Metadata={title:"Sign in to DevisVéto",robots:{index:false,follow:false}};
export default function EnglishLogin(){return <main lang="en" className="min-h-screen bg-[#f4f7f4]"><EnglishNav/><section className="mx-auto max-w-xl px-5 py-16"><div className="rounded-[30px] bg-white p-8 shadow-lg"><h1 className="font-serif text-4xl text-[#123f38]">Your pets and reports, in one place.</h1><p className="mt-4 leading-7 text-[#58756e]">Sign in with a secure email link. No password required.</p><LoginForm locale="en"/></div></section><EnglishFooter/></main>}