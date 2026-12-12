import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, FileText, FolderKanban, Mail, ShieldCheck, Sparkles, Wallet, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

const features=[
 {icon:Mail,title:"Bring in financial emails",description:"Connect Gmail with read-only permission and collect relevant invoices, receipts and payment messages."},
 {icon:FileText,title:"Keep every document",description:"Store statements, receipts and invoices in a private archive you can search and reopen later."},
 {icon:Wallet,title:"Understand your cash flow",description:"Organize income, expenses, refunds and transfers with a review trail for every record."},
 {icon:FolderKanban,title:"See project finances clearly",description:"Assign costs and income to projects, compare them with budgets and prepare close reports."},
 {icon:Sparkles,title:"Get help understanding records",description:"Ask questions about imported records and use AI extraction to prepare entries for your review."},
 {icon:ShieldCheck,title:"Keep evidence connected",description:"Trace report figures back to the transactions and source documents behind them."},
];

export const dynamic = "force-dynamic";

export default async function Home(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(user)redirect("/dashboard");
 return <main className="min-h-screen overflow-hidden bg-[#f8faf7] text-[#203128]">
  <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
   <Link href="/" className="flex items-center gap-3 text-xl font-semibold tracking-tight text-[#183b2c]"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e6f1e9] text-lg font-bold text-[#2f765b]">B</span>billora</Link>
   <nav className="flex items-center gap-3"><Link href="/login" className="rounded-xl px-3 py-2 text-sm font-semibold text-[#496452] hover:bg-white">Sign in</Link><Link href="/signup" className="flex items-center gap-2 rounded-xl bg-[#2f765b] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#245f48]">Get started <ArrowRight size={15}/></Link></nav>
  </header>
  <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 md:px-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:pb-28 lg:pt-20">
   <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-[#e6f1e9] opacity-70 blur-3xl"/>
   <div className="relative">
    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dce8dd] bg-white/80 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#4b7658]"><span className="h-1.5 w-1.5 rounded-full bg-[#65a27a]"/> FINANCIAL CLARITY, WITHOUT THE CHAOS</div>
    <h1 className="max-w-2xl text-5xl font-semibold leading-[1.04] tracking-[-.055em] text-[#1c2b23] sm:text-6xl lg:text-[68px]">Your money has a story. <span className="text-[#4a8761]">See the whole picture.</span></h1>
    <p className="mt-7 max-w-xl text-base leading-8 text-[#748178]">Bring financial emails, bills, receipts and project costs together. Billora organizes the evidence, helps you understand the numbers and keeps your reports within reach.</p>
    <div className="mt-9 flex flex-wrap items-center gap-3"><Link href="/signup" className="flex h-12 items-center gap-2 rounded-xl bg-[#2f765b] px-5 text-sm font-semibold text-white shadow-lg shadow-[#2f765b]/15 hover:bg-[#245f48]">Create your workspace <ArrowRight size={16}/></Link><Link href="/login" className="flex h-12 items-center rounded-xl border border-[#dfe8df] bg-white px-5 text-sm font-semibold text-[#45634f] hover:bg-[#f5f8f4]">I already have an account</Link></div>
    <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#7d8b81]"><span className="flex items-center gap-2"><CheckCircle2 size={14} className="text-[#4d9365}"/> Read-only Gmail connection</span><span className="flex items-center gap-2"><CheckCircle2 size={14} className="text-[#4d9365}"/> Private document archive</span></div>
   </div>
   <div className="relative mx-auto w-full max-w-xl">
    <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-[#dfeee2] blur-3xl"/>
    <div className="relative rounded-[28px] border border-[#e3ebe2] bg-white p-5 shadow-[0_28px_90px_rgba(40,72,49,.12)] sm:p-7">
     <div className="flex items-center justify-between border-b border-[#edf1ec] pb-5"><div><p className="text-xs font-semibold text-[#2c4535]">Your financial workspace</p><p className="mt-1 text-[10px] text-[#98a49b]">A clearer view of your records</p></div><div className="rounded-lg bg-[#edf5ee] px-2.5 py-1.5 text-[9px] font-semibold text-[#438263]">PRIVATE BY DEFAULT</div></div>
     <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-[#f5f8f4] p-4"><p className="text-[10px] text-[#849187]">Income & expenses</p><p className="mt-2 text-sm font-semibold text-[#304536]">One ledger</p><div className="mt-4 flex h-8 items-end gap-1.5">{[35,55,43,72,50,88,66,96,73,83,61,91].map((h,i)=><span key={i} className="flex-1 rounded-t bg-[#8ab398]" style={{height:h+"%"}}/>)}</div></div><div className="rounded-2xl bg-[#f5f8f4] p-4"><p className="text-[10px] text-[#849187]">Your documents</p><p className="mt-2 text-sm font-semibold text-[#304536]">Always within reach</p><div className="mt-4 space-y-2"><div className="flex items-center gap-2 rounded-lg bg-white p-2"><FileText size={13} className="text-[#679276}"/><span className="text-[9px] text-[#718078]">Invoice.pdf</span></div><div className="flex items-center gap-2 rounded-lg bg-white p-2"><FileText size={13} className="text-[#679276}"/><span className="text-[9px] text-[#718078]">Bank statement.pdf</span></div></div></div></div>
     <div className="mt-3 rounded-2xl border border-[#e7eee6] p-4"><div className="flex items-center gap-2 text-xs font-semibold text-[#3b5944]"><Sparkles size={14} className="text-[#4d9365}"/> A more useful monthly close</div><div className="mt-3 grid grid-cols-3 gap-2">{["Verified records","Source evidence","Clear summaries"].map(t=><div key={t} className="rounded-lg bg-[#f7f9f6] px-2 py-3 text-center text-[9px] font-medium text-[#7a887e]">{t}</div>)}</div></div>
     <p className="mt-4 text-center text-[9px] text-[#a0aaa2]">Illustrative product preview · no real financial data</p>
    </div>
   </div>
  </section>
  <section className="border-y border-[#e8eee7] bg-white/70 py-16 sm:py-20"><div className="mx-auto max-w-7xl px-5 md:px-10"><div className="max-w-2xl"><p className="text-[11px] font-bold tracking-[.18em] text-[#6c8b75]">ONE PLACE FOR THE WHOLE PICTURE</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#203128] sm:text-4xl">Less hunting through inboxes. More confidence in your numbers.</h2><p className="mt-4 text-sm leading-7 text-[#7b887f]">From a single receipt to a multi-project business, Billora keeps the source documents and financial records connected.</p></div><div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(f=>{const Icon=f.icon;return <article key={f.title} className="rounded-2xl border border-[#e8eee7] bg-white p-6"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf5ee] text-[#438263]"><Icon size={19}/></div><h3 className="mt-5 text-sm font-semibold text-[#304536]">{f.title}</h3><p className="mt-2 text-xs leading-6 text-[#849087]">{f.description}</p></article>})}</div></div></section>
  <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:px-10 lg:grid-cols-2 lg:items-center lg:py-20"><div><p className="text-[11px] font-bold tracking-[.18em] text-[#6c8b75]">BUILT AROUND TRUST</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Your records stay yours. Your decisions stay yours.</h2><p className="mt-4 text-sm leading-7 text-[#7b887f]">Billora separates extracted suggestions from verified transactions. You review uncertain details before they affect reports, and reports explain what they include and exclude.</p></div><div className="rounded-2xl border border-[#e3ebe2] bg-white p-6"><div className="space-y-5">{[{title:"Original documents",desc:"Stored in a private workspace archive."},{title:"Human-reviewed records",desc:"AI suggestions do not become verified facts automatically."},{title:"Traceable reports",desc:"Headline totals are based on verified records and disclose exclusions."}].map((item,i)=><div key={item.title} className="flex gap-4"><div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#edf5ee] text-xs font-bold text-[#438263]">0{i+1}</div><div><p className="text-sm font-semibold text-[#304536]">{item.title}</p><p className="mt-1 text-xs leading-5 text-[#849087]">{item.desc}</p></div></div>)}</div></div></section>
  <section className="px-5 pb-20 md:px-10"><div className="mx-auto max-w-7xl rounded-[28px] bg-[#214c37] px-7 py-12 text-center text-white sm:px-12"><p className="text-[10px] font-bold tracking-[.2em] text-[#b9d5c0]">START WITH A CLEARER VIEW</p><h2 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Make your financial records easier to live with.</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#d1e0d4]">Create a workspace, add your first documents and build from there.</p><Link href="/signup" className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#28583f] hover:bg-[#eff6ef]">Get started with Billora <ArrowRight size={15}/></Link></div></section>
  <footer className="border-t border-[#e8eee7] bg-white px-5 py-7 md:px-10"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 text-[10px] text-[#91a096] sm:flex-row"><span>© {new Date().getFullYear()} Billora. Every transaction. Every document. One place.</span><span>Financial records management · Not an audited accounting or tax service.</span></div></footer>
 </main>;
}
