"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChevronDown, CircleHelp, FileText,
  FolderKanban, LayoutDashboard, Mail, Plus, Search, Settings2, ShieldCheck,
  Sparkles, Wallet, ArrowUpRight as External, MoreHorizontal, Clock3,
  ReceiptText, TrendingUp, UploadCloud, Menu, X
} from "lucide-react";

const transactions = [
  { name: "Northstar Office Supplies", category: "Office supplies", date: "Today, 10:42 AM", amount: -284.5, type: "Expense", initials: "N", color: "bg-amber-100 text-amber-800", doc: "Invoice · PDF" },
  { name: "Acme Client Payment", category: "Client payment", date: "Yesterday", amount: 4250, type: "Income", initials: "A", color: "bg-emerald-100 text-emerald-800", doc: "Payment advice · PDF" },
  { name: "Workspace Monthly", category: "Software", date: "Dec 8, 2026", amount: -24, type: "Expense", initials: "W", color: "bg-violet-100 text-violet-800", doc: "Email receipt" },
  { name: "Harbor Utilities", category: "Utilities", date: "Dec 6, 2026", amount: -118.2, type: "Expense", initials: "H", color: "bg-sky-100 text-sky-800", doc: "Utility bill · PDF" },
];

const nav = [
  { label: "Workspace", items: [{ name: "Overview", icon: LayoutDashboard }, { name: "Transactions", icon: Wallet }, { name: "Documents", icon: FileText }, { name: "Reports", icon: TrendingUp }, { name: "Projects", icon: FolderKanban }] },
  { label: "Manage", items: [{ name: "Email connections", icon: Mail }, { name: "AI assistant", icon: Sparkles }] },
];

export default function Home() {
  const router = useRouter();
  const [active, setActive] = useState("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState("This month");
  const [notice, setNotice] = useState("You're viewing a sample workspace. Connect your accounts when secure integrations are ready.");
  const filtered = transactions.filter(t => (t.name + t.category).toLowerCase().includes(query.toLowerCase()));

  return (
    <main className="min-h-screen lg:flex">
      {mobileNav && <button aria-label="Close navigation" onClick={() => setMobileNav(false)} className="fixed inset-0 z-40 bg-black/30 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-[#e8ede8] bg-white px-5 py-6 transition-transform lg:static lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e6f1e9] text-lg font-bold text-[#2f765b]">B</div>
            <div><div className="text-[19px] font-semibold tracking-tight">billora</div><div className="text-[9px] font-semibold tracking-[.2em] text-[#829087]">FINANCIAL CLARITY</div></div>
          </div>
          <button onClick={() => setMobileNav(false)} className="rounded-lg p-2 text-slate-500 lg:hidden"><X size={18}/></button>
        </div>
        <div className="mb-7 rounded-xl border border-[#e8ede8] p-3">
          <div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-lg bg-[#f0f4ef] text-xs font-semibold">WS</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">My workspace</p><p className="text-[10px] text-[#829087]">Personal & business</p></div><ChevronDown size={15} className="text-slate-400"/></div>
        </div>
        {nav.map(group => <div key={group.label} className="mb-7"><p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#9aa59d]">{group.label}</p><div className="space-y-1">{group.items.map(item => { const Icon = item.icon; return <button key={item.name} onClick={() => { const routes: Record<string,string> = { "Overview":"/dashboard", "Transactions":"/transactions", "Documents":"/documents", "Reports":"/reports", "Projects":"/projects", "Email connections":"/email", "Settings":"/settings" }; router.push(routes[item.name] ?? "/dashboard"); setMobileNav(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${active === item.name ? "bg-[#eaf3ec] font-semibold text-[#286448]" : "text-[#68766e] hover:bg-[#f5f7f4]"}`}><Icon size={17}/>{item.name}{item.name === "Email connections" && <span className="ml-auto h-2 w-2 rounded-full bg-amber-400"/>}</button>})}</div></div>)}
        <div className="mt-auto rounded-2xl bg-[#f5f8f4] p-4"><div className="mb-2 flex items-center gap-2 text-[#2f765b]"><ShieldCheck size={16}/><span className="text-xs font-semibold">Privacy comes first</span></div><p className="text-[11px] leading-relaxed text-[#758178]">Your financial documents should always remain yours. Secure connections and private storage are part of our foundation.</p><button onClick={() => setNotice("Security features are being implemented. This preview does not store real financial information.")} className="mt-3 text-[11px] font-semibold text-[#2f765b]">Our security principles <External size={11} className="ml-1 inline"/></button></div>
        <button onClick={() => router.push("/settings")} className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] text-[#68766e] hover:bg-[#f5f7f4]"><Settings2 size={17}/> Settings</button>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#e8ede8] bg-[#f6f8f5]/90 px-5 backdrop-blur md:px-9">
          <div className="flex items-center gap-3"><button aria-label="Open navigation" onClick={() => setMobileNav(true)} className="rounded-lg p-2 hover:bg-white lg:hidden"><Menu size={19}/></button><div><p className="text-[11px] text-[#87938a]">Workspace / {active}</p><h1 className="text-[15px] font-semibold">{active}</h1></div></div>
          <div className="flex items-center gap-2"><button aria-label="Help" className="hidden rounded-xl p-2.5 text-[#758178] hover:bg-white sm:block"><CircleHelp size={18}/></button><button aria-label="Notifications" onClick={() => setNotice("You're all caught up. Notifications will appear here.")} className="relative rounded-xl p-2.5 text-[#758178] hover:bg-white"><Bell size={18}/><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-400"/></button><div className="ml-1 hidden items-center gap-2 sm:flex"><Link href="/login" className="rounded-xl px-3 py-2 text-xs font-semibold text-[#42634e] hover:bg-white">Sign in</Link><Link href="/signup" className="rounded-xl bg-[#2f765b] px-3 py-2 text-xs font-semibold text-white hover:bg-[#245f48]">Create account</Link></div><div className="ml-1 grid h-8 w-8 place-items-center rounded-full bg-[#dcebe0] text-[11px] font-semibold text-[#2f765b]">U</div></div>
        </header>

        <div className="mx-auto max-w-[1440px] px-5 py-7 md:px-9 md:py-9">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-1 text-xs font-medium text-[#87938a]">Saturday, December 12, 2026</p><h2 className="text-[26px] font-semibold tracking-tight md:text-[30px]">Good afternoon<span className="text-[#2f765b]">.</span></h2><p className="mt-1 text-sm text-[#7d8981]">Here&apos;s the picture of your financial world.</p></div><div className="flex gap-2"><select value={period} onChange={e => setPeriod(e.target.value)} className="rounded-xl border border-[#e3e9e2] bg-white px-3 py-2.5 text-xs font-medium outline-none"><option>This month</option><option>Last month</option><option>This year</option></select><button onClick={() => router.push("/documents")} className="flex items-center gap-2 rounded-xl bg-[#2f765b] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#245f48]"><Plus size={15}/> Add document</button></div></div>

          <div className="mb-5 rounded-xl border border-[#eadfbe] bg-[#fffaf0] px-4 py-3 text-xs leading-relaxed text-[#806b3f]">{notice}</div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[{label:"Total income",value:"$8,420.00",delta:"+12.8% vs last month",icon:ArrowDownLeft,positive:true},{label:"Total expenses",value:"$3,284.70",delta:"−4.2% vs last month",icon:ArrowUpRight,positive:true},{label:"Net cash flow",value:"$5,135.30",delta:"61% of income retained",icon:Wallet,positive:true},{label:"Documents stored",value:"128",delta:"12 need review",icon:FileText,positive:false}].map((card,i) => {const Icon=card.icon;return <div key={card.label} className="rounded-2xl border border-[#e8ede8] bg-white p-5 shadow-[0_5px_24px_rgba(28,55,42,.025)]"><div className="mb-5 flex items-center justify-between"><span className="text-xs font-medium text-[#77847b]">{card.label}</span><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#eff5ef] text-[#438263]"><Icon size={16}/></span></div><p className="text-[25px] font-semibold tracking-tight">{card.value}</p><p className="mt-2 text-[10px] text-[#87938a]">{card.delta}</p></div>})}
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
            <div className="rounded-2xl border border-[#e8ede8] bg-white p-5 md:p-6"><div className="mb-6 flex items-center justify-between"><div><h3 className="text-sm font-semibold">Cash flow</h3><p className="mt-1 text-[11px] text-[#89948c]">Income and expenses over time · sample data</p></div><button className="rounded-lg p-2 text-[#87938a] hover:bg-[#f5f7f4]"><MoreHorizontal size={18}/></button></div><div className="flex h-[190px] items-end gap-3 border-b border-[#edf0ec] px-1 sm:gap-5">{[{m:"Jul",a:58,b:24},{m:"Aug",a:72,b:34},{m:"Sep",a:63,b:29},{m:"Oct",a:85,b:38},{m:"Nov",a:75,b:31},{m:"Dec",a:96,b:43}].map(d=><div key={d.m} className="flex flex-1 flex-col items-center gap-2"><div className="flex h-[155px] w-full items-end justify-center gap-1"><div style={{height:d.a+"%"}} className="w-3 rounded-t-md bg-[#79ad8c] sm:w-5"/><div style={{height:d.b+"%"}} className="w-3 rounded-t-md bg-[#e7c9a0] sm:w-5"/></div><span className="pb-2 text-[10px] text-[#89948c]">{d.m}</span></div>)}</div><div className="mt-4 flex gap-5"><span className="flex items-center gap-2 text-[10px] text-[#77847b]"><i className="h-2 w-2 rounded-full bg-[#79ad8c]"/> Income</span><span className="flex items-center gap-2 text-[10px] text-[#77847b]"><i className="h-2 w-2 rounded-full bg-[#e7c9a0]"/> Expenses</span></div></div>

            <div className="rounded-2xl border border-[#dfeae1] bg-[#edf5ee] p-5 md:p-6"><div className="mb-4 flex items-center gap-2 text-[#347454]"><Sparkles size={17}/><span className="text-xs font-semibold">Billora insights</span><span className="ml-auto rounded-full bg-white/80 px-2 py-1 text-[9px] font-medium text-[#63806c]">Preview</span></div><h3 className="text-[17px] font-semibold leading-snug">A clearer month starts here.</h3><p className="mt-2 text-xs leading-relaxed text-[#687d6e]">Once your accounts and documents are connected, Billora will surface meaningful patterns, unusual changes and items that may need your attention.</p><div className="mt-5 space-y-3"><div className="rounded-xl bg-white/80 p-3"><p className="text-[11px] font-semibold text-[#385b45]">Document completeness</p><p className="mt-1 text-[10px] leading-relaxed text-[#7d8d80]">See which transactions have supporting receipts or invoices.</p></div><div className="rounded-xl bg-white/80 p-3"><p className="text-[11px] font-semibold text-[#385b45]">Project performance</p><p className="mt-1 text-[10px] leading-relaxed text-[#7d8d80]">Understand budgets, costs and outstanding payments by project.</p></div></div><button onClick={() => setNotice("The AI assistant will be added after the financial records and extraction workflows are complete.")} className="mt-4 flex items-center gap-2 text-[11px] font-semibold text-[#2f765b]">Explore AI assistant <External size={12}/></button></div>
          </div>

          <div className="mt-5 rounded-2xl border border-[#e8ede8] bg-white p-5 md:p-6"><div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h3 className="text-sm font-semibold">Recent activity</h3><p className="mt-1 text-[11px] text-[#89948c]">A quick look at your latest financial records</p></div><div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa59d]"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search activity..." className="w-full rounded-xl border border-[#e8ede8] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#8bb99a] sm:w-56"/></div></div><div className="space-y-1">{filtered.map(t=><div key={t.name} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-[#f8faf7]"><div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-semibold ${t.color}`}>{t.initials}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{t.name}</p><p className="mt-1 text-[10px] text-[#929c94]">{t.category} · {t.date}</p></div><span className="hidden rounded-lg bg-[#f5f7f4] px-2 py-1 text-[10px] text-[#77847b] sm:block">{t.doc}</span><p className={`whitespace-nowrap text-xs font-semibold ${t.amount>0?"text-[#2f765b]":"text-[#26332c]"}`}>{t.amount>0?"+":"−"}${Math.abs(t.amount).toLocaleString("en-US",{minimumFractionDigits:2})}</p></div>)}{filtered.length===0&&<p className="py-8 text-center text-xs text-[#89948c]">No matching sample activity.</p>}</div><button onClick={()=>router.push("/transactions")} className="mt-3 text-[11px] font-semibold text-[#2f765b]">View all activity <External size={11} className="ml-1 inline"/></button></div>

          <footer className="flex flex-col justify-between gap-2 py-7 text-[10px] text-[#9aa49c] sm:flex-row"><span>© 2026 Billora. Your financial world, in one place.</span><span>Preview workspace · Sample figures only</span></footer>
        </div>
      </section>
    </main>
  );
}
