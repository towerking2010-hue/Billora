"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {  Check, Pencil, Plus, Search, Trash2, Wallet, FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatMoneyUnits, toMoneyUnits } from "@/lib/finance/money";

export type TransactionRow = {
  id: string; kind: "income" | "expense" | "transfer" | "refund" | "fee" | "adjustment";
  transaction_date: string; description: string; counterparty: string | null;
  amount: number | string; currency: string; category: string | null; project_id: string | null;
  review_status: "needs_review" | "verified" | "rejected"; document_id: string | null; source_data?: Record<string,unknown>;
};
export type ProjectOption = { id: string; name: string; currency: string };
type Draft = { document_id: string; kind: TransactionRow["kind"]; transaction_date: string; description: string; counterparty: string; amount: string; currency: string; category: string; project_id: string };
const blank: Draft = { document_id: "", kind: "expense", transaction_date: new Date().toISOString().slice(0,10), description: "", counterparty: "", amount: "", currency: "AED", category: "", project_id: "" };
const money = (amount: number | string, currency: string) => formatMoneyUnits(toMoneyUnits(amount),currency);
const labels: Record<TransactionRow["kind"],string> = {income:"Income",expense:"Expense",transfer:"Transfer",refund:"Refund",fee:"Fee",adjustment:"Adjustment"};

export function TransactionsManager({workspaceId,initialTransactions,projects,documents,userId,canEdit,canDelete}:{workspaceId:string;initialTransactions:TransactionRow[];projects:ProjectOption[];documents:{id:string;original_filename:string;storage_path:string}[];userId:string;canEdit:boolean;canDelete:boolean}) {
  const [rows,setRows] = useState(initialTransactions);
  const [draft,setDraft] = useState<Draft>(blank);
  const [editing,setEditing] = useState<string|null>(null);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("all");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const supabase = createClient();
  const filtered = useMemo(()=>rows.filter(r=>(filter==="all"||r.kind===filter)&&[r.description,r.counterparty??"",r.category??""].join(" ").toLowerCase().includes(query.toLowerCase())),[rows,filter,query]);

  function startEdit(row:TransactionRow) {
    setEditing(row.id);
    setDraft({kind:row.kind,transaction_date:row.transaction_date,description:row.description,counterparty:row.counterparty??"",amount:String(row.amount),currency:row.currency,category:row.category??"",project_id:row.project_id??"",document_id:row.document_id??""});
    setMessage("");
  }
  function reset() { setDraft(blank); setEditing(null); }

  async function save(e:React.FormEvent) {
    e.preventDefault();
    const amount=Number(draft.amount);
    if (!/^\d{1,16}(\.\d{1,4})?$/.test(draft.amount)||!Number.isFinite(amount)||amount<=0||!/^[A-Z]{3}$/.test(draft.currency.toUpperCase())||!draft.description.trim()) {setMessage("Enter a description, a positive amount with up to four decimal places, and a three-letter currency code.");return;}
    setBusy(true);setMessage("");
    const payload={workspace_id:workspaceId,kind:draft.kind,transaction_date:draft.transaction_date,description:draft.description.trim(),counterparty:draft.counterparty.trim()||null,amount:draft.amount,currency:draft.currency.toUpperCase(),category:draft.category.trim()||null,project_id:draft.project_id||null,document_id:draft.document_id||null,review_status:"needs_review" as const};
    try {
      if(editing) {
        const {data,error}=await supabase.from("financial_transactions").update(payload).eq("id",editing).eq("workspace_id",workspaceId).select("id,kind,transaction_date,description,counterparty,amount,currency,category,project_id,review_status,document_id,source_data").single();
        if(error)throw error;
        setRows(old=>old.map(r=>r.id===editing?data as TransactionRow:r));
      } else {
        const {data,error}=await supabase.from("financial_transactions").insert({...payload,created_by:userId}).select("id,kind,transaction_date,description,counterparty,amount,currency,category,project_id,review_status,document_id,source_data").single();
        if(error)throw error;
        setRows(old=>[data as TransactionRow,...old]);
      }
      reset();setMessage("Transaction saved. Review it and attach supporting evidence when available.");
    } catch(err) {setMessage(err instanceof Error?err.message:"Could not save transaction.");}
    finally{setBusy(false);}
  }

  async function openSource(id:string){const doc=documents.find(item=>item.id===id);if(!doc){setMessage("The original document is no longer available.");return;}const {data,error}=await supabase.storage.from("billora-documents").createSignedUrl(doc.storage_path,60);if(error||!data?.signedUrl){setMessage("Could not open the original supporting document.");return;}window.open(data.signedUrl,"_blank","noopener,noreferrer");}\n\n  async function verify(id:string) {
    const row=rows.find(item=>item.id===id);
    if(typeof row?.source_data?.possible_duplicate_of==="string"&&!window.confirm("Billora found a possible matching transaction. Verify this record anyway? Compare both source documents before continuing."))return;
    const {error}=await supabase.from("financial_transactions").update({review_status:"verified"}).eq("id",id).eq("workspace_id",workspaceId);
    if(error){setMessage(error.message);return;}
    setRows(old=>old.map(r=>r.id===id?{...r,review_status:"verified"}:r));
  }
  async function remove(id:string) {
    if(!window.confirm("Delete this transaction record? Its source document will not be deleted."))return;
    const {error}=await supabase.from("financial_transactions").delete().eq("id",id).eq("workspace_id",workspaceId);
    if(error){setMessage(error.message);return;}
    setRows(old=>old.filter(r=>r.id!==id));if(editing===id)reset();setMessage("Transaction record deleted. Source documents are unchanged.");
  }

  return <main className="min-h-screen bg-[#f6f8f5]">
    <header className="flex items-center justify-between border-b border-[#e8ede8] bg-white px-5 py-4 md:px-9"><Link href="/dashboard" className="flex items-center gap-3 text-lg font-semibold text-[#183b2c]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6f1e9] text-[#2f765b]">B</span>billora</Link><Link href="/" className="text-xs font-semibold text-[#47775a]">← Overview</Link></header>
    <div className="mx-auto max-w-6xl px-5 py-9 md:px-9">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-[11px] font-bold uppercase tracking-[.18em] text-[#6c8b75]">FINANCIAL LEDGER</p><h1 className="text-3xl font-semibold tracking-tight text-[#1c2b23]">Transactions</h1><p className="mt-2 text-sm text-[#7d8981]">Record income, expenses, refunds and transfers with a clear review trail.</p></div><div className="rounded-xl border border-[#dfe9df] bg-white px-4 py-3 text-xs text-[#617368]"><Wallet size={15} className="mr-2 inline"/> {rows.length} records</div></div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">
        <section className="overflow-hidden rounded-2xl border border-[#e8ede8] bg-white">
          <div className="flex flex-col gap-3 border-b border-[#edf0ec] p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2"><select value={filter} onChange={e=>setFilter(e.target.value)} className="h-9 rounded-xl border border-[#e5ebe4] bg-white px-3 text-xs"><option value="all">All types</option>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><label className="flex h-9 items-center gap-2 rounded-xl border border-[#e5ebe4] px-3 text-[#8a958d]"><Search size={14}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search ledger…" className="w-36 bg-transparent text-xs outline-none sm:w-48"/></label></div><span className="text-[11px] text-[#89948c]">Showing {filtered.length} of {rows.length}</span></div>
          {filtered.length?<div className="divide-y divide-[#f0f2ef]">{filtered.map(r=><div key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-4 md:px-5"><div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${r.kind==="income"?"bg-[#edf5ee] text-[#438263]":"bg-[#f3f4f1] text-[#718078]"}`}>{r.kind==="income"?"+":"−"}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-[#33463a]">{r.description}</p><p className="mt-1 text-[10px] text-[#8a958d]">{r.transaction_date} · {r.category||labels[r.kind]}{r.counterparty?" · "+r.counterparty:""}</p></div><div className="flex items-center gap-2"><span className="hidden rounded-lg bg-[#f5f7f4] px-2 py-1 text-[9px] text-[#77847b] sm:inline">{r.review_status==="needs_review"?"Needs review":r.review_status}</span>{typeof r.source_data?.possible_duplicate_of==="string"&&<span className="rounded-lg bg-[#fff4e8] px-2 py-1 text-[9px] font-semibold text-[#9a6d3d]">Possible duplicate</span>}<strong className={`whitespace-nowrap text-xs ${r.kind==="income"?"text-[#2f765b]":"text-[#26332c]"}`}>{money(r.amount,r.currency)}</strong>{r.document_id&&<button onClick={()=>openSource(r.document_id!)} title="Open original supporting document" className="rounded-lg p-2 text-[#438263] hover:bg-[#edf5ee]"><FileText size={14}/></button>}{canEdit&&<button onClick={()=>startEdit(r)} title="Edit" className="rounded-lg p-2 text-[#74857a] hover:bg-[#f3f7f2]"><Pencil size={14}/></button>}{canEdit&&r.review_status!=="verified"&&<button onClick={()=>verify(r.id)} title="Mark verified" className="rounded-lg p-2 text-[#438263] hover:bg-[#edf5ee]"><Check size={14}/></button>}{canDelete&&<button onClick={()=>remove(r.id)} title="Delete" className="rounded-lg p-2 text-[#a26d65] hover:bg-[#fff2ef]"><Trash2 size={14}/></button>}</div></div>)}</div>:<div className="px-6 py-16 text-center"><Wallet size={26} className="mx-auto mb-3 text-[#9aaca0]"/><p className="text-sm font-semibold text-[#53645a]">No transactions found</p><p className="mt-1 text-xs text-[#98a39b]">Add your first income or expense using the form.</p></div>}
        </section>
        <section className="h-fit rounded-2xl border border-[#e8ede8] bg-white p-5"><div className="mb-4 flex items-center gap-2"><Plus size={16} className="text-[#438263]"/><h2 className="text-sm font-semibold">{editing?"Edit transaction":"Add transaction"}</h2></div><form onSubmit={save} className="grid gap-3"><fieldset disabled={!canEdit} className="grid gap-3">
          <label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Type<select value={draft.kind} onChange={e=>setDraft({...draft,kind:e.target.value as Draft["kind"]})} className="h-10 rounded-xl border border-[#e5ebe4] px-3 text-xs">{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
          <label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Description<input required maxLength={180} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})} placeholder="e.g. Client payment" className="h-10 rounded-xl border border-[#e5ebe4] px-3 text-xs"/></label>
          <label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Counterparty<input maxLength={160} value={draft.counterparty} onChange={e=>setDraft({...draft,counterparty:e.target.value})} placeholder="Customer or supplier" className="h-10 rounded-xl border border-[#e5ebe4] px-3 text-xs"/></label>
          <div className="grid grid-cols-[1fr_88px] gap-2"><label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Amount<input type="number" required min="0.0001" step="0.0001" value={draft.amount} onChange={e=>setDraft({...draft,amount:e.target.value})} placeholder="0.00" className="h-10 rounded-xl border border-[#e5ebe4] px-3 text-xs"/></label><label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Currency<input required maxLength={3} minLength={3} value={draft.currency} onChange={e=>setDraft({...draft,currency:e.target.value.toUpperCase()})} className="h-10 rounded-xl border border-[#e5ebe4] px-2 text-xs uppercase"/></label></div>
          <label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Date<input type="date" required value={draft.transaction_date} onChange={e=>setDraft({...draft,transaction_date:e.target.value})} className="h-10 rounded-xl border border-[#e5ebe4] px-3 text-xs"/></label>
          <label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Category<input maxLength={80} value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})} placeholder="Travel, software, sales…" className="h-10 rounded-xl border border-[#e5ebe4] px-3 text-xs"/></label>
          <label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Project (optional)<select value={draft.project_id} onChange={e=>setDraft({...draft,project_id:e.target.value})} className="h-10 rounded-xl border border-[#e5ebe4] px-3 text-xs"><option value="">No project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="grid gap-1 text-[11px] font-semibold text-[#53645a]">Supporting document (optional)<select value={draft.document_id} onChange={e=>setDraft({...draft,document_id:e.target.value})} className="h-10 rounded-xl border border-[#e5ebe4] px-3 text-xs"><option value="">No linked document</option>{documents.map(d=><option key={d.id} value={d.id}>{d.original_filename}</option>)}</select></label>
          <button disabled={busy||!canEdit} className="mt-1 flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2f765b] text-xs font-semibold text-white disabled:opacity-60">{busy?"Saving…":editing?"Save changes":"Add to ledger"}</button>
          {editing&&canEdit&&<button type="button" onClick={reset} className="h-9 rounded-xl border border-[#e5ebe4] text-xs text-[#66756b]">Cancel edit</button>}
          </fieldset>
          {!canEdit&&<p className="text-[11px] text-[#89948c]">You have read-only access to this workspace.</p>}
          {message&&<p role="status" className="rounded-lg bg-[#f0f6f0] p-3 text-[11px] leading-5 text-[#45684f]">{message}</p>}
        </form></section>
      </div>
      <p className="mt-5 text-center text-[10px] leading-5 text-[#98a39b]">Amounts are stored as exact database decimals. Transfers are tracked separately and should not be counted as income or expenses in reports.</p>
    </div>
  </main>;
}
