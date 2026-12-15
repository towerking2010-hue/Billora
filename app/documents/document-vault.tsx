"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowDownToLine, FileText, FolderOpen, Search, ShieldCheck, Upload, Sparkles, Check, Eye, ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatMoneyUnits, toMoneyUnits } from "@/lib/finance/money";

export type VaultDocument = {
  id: string;
  project_id?: string | null;
  original_filename: string;
  kind: "receipt" | "invoice" | "bank_statement" | "bill" | "contract" | "other";
  mime_type: string;
  size_bytes: number;
  sha256: string | null;
  created_at: string;
  review_status: "needs_review" | "verified" | "rejected";
  vendor_name: string | null;
  total_amount: number | string | null;
  currency: string | null;
  storage_path: string;
  document_date?: string | null;
  extraction_status?: string;
  extraction_error?: string | null;
  extraction_data?: Record<string, unknown> | null;
};

const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "text/csv", "text/plain", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel"]);
const kindLabels: Record<VaultDocument["kind"], string> = { receipt: "Receipt", invoice: "Invoice", bank_statement: "Bank statement", bill: "Bill", contract: "Contract", other: "Other" };

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentVault({ workspaceId, userId, initialDocuments, linkedDocumentIds, projects,canEdit,baseCurrency }: { workspaceId: string; userId: string; initialDocuments: VaultDocument[]; linkedDocumentIds: string[]; projects:{id:string;name:string}[]; canEdit:boolean;baseCurrency:string }) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | VaultDocument["kind"]>("all");
  const [monthFilter, setMonthFilter] = useState("");
  const [kind, setKind] = useState<VaultDocument["kind"]>("other");
  const [projectId,setProjectId]=useState("");
  const [busy, setBusy] = useState(false);
  const [extracting, setExtracting] = useState<string | null>(null);
  const [bulkExtracting,setBulkExtracting]=useState(false);
  const [generatingReports,setGeneratingReports]=useState(false);
  const [linked, setLinked] = useState(new Set(linkedDocumentIds));
  const [message, setMessage] = useState("");
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [pdfPasswords,setPdfPasswords]=useState<Record<string,string>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const filtered = useMemo(() => documents.filter((doc) => {const q=query.trim().toLowerCase();const date=(doc.document_date??doc.created_at.slice(0,10)).slice(0,7);const matchesText=!q||doc.original_filename.toLowerCase().includes(q)||(doc.vendor_name??"").toLowerCase().includes(q)||String(doc.total_amount??"").includes(q)||(doc.currency??"").toLowerCase().includes(q);return matchesText&&(kindFilter==="all"||doc.kind===kindFilter)&&(!monthFilter||date===monthFilter);}), [documents, query, kindFilter, monthFilter]);

  async function upload(file?: File) { if (file) await uploadMany([file]); }

  async function uploadMany(files: File[]) {
    if (!files.length) return;
    setBusy(true); setMessage("");
    const uploaded: VaultDocument[] = []; const failed: string[] = [];
    try {
      for (const file of files) {
        if (!allowedTypes.has(file.type)) { failed.push(file.name + " (unsupported file type)"); continue; }
        if (file.size <= 0 || file.size > 25 * 1024 * 1024) { failed.push(file.name + " (must be 1 byte–25 MB)"); continue; }
        try {
          const prepare = await fetch("/api/documents/upload", { method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({filename:file.name,mimeType:file.type,size:file.size,kind,projectId}) });
          const ticket = await prepare.json();
          if (!prepare.ok) throw new Error(ticket.error ?? "Could not prepare upload.");
          const storage=createClient().storage.from("billora-documents");
          const {error:storageError}=await storage.uploadToSignedUrl(ticket.path,ticket.token,file,{contentType:file.type,upsert:false});
          if(storageError) throw new Error("Secure storage upload failed: "+storageError.message);
          const complete=await fetch("/api/documents/upload/complete",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:ticket.id,path:ticket.path,filename:file.name,mimeType:file.type,size:file.size,kind,projectId})});
          const result=await complete.json();
          if(!complete.ok) throw new Error(result.error??"Could not finalize document upload.");
          uploaded.push(result.document as VaultDocument);
        } catch (error) { failed.push(file.name + " (" + (error instanceof Error ? error.message : "upload failed") + ")"); }
      }
      if (uploaded.length) setDocuments(current => [...uploaded, ...current]);
      setMessage(uploaded.length + " file(s) securely added to your vault." + (failed.length ? " " + failed.length + " file(s) could not be uploaded: " + failed.slice(0, 3).join("; ") : ""));
      if (inputRef.current) inputRef.current.value = "";
    } finally { setBusy(false); }
  }

  async function extract(doc: VaultDocument, password=pdfPasswords[doc.id]??"") {
    setExtracting(doc.id); setMessage("");
    try {
      const response = await fetch(`/api/documents/${doc.id}/extract`, { method: "POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password}) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Extraction failed.");
      setDocuments(old => old.map(item => item.id === doc.id ? { ...item, kind: result.extraction.document_type, vendor_name: result.extraction.vendor_name, document_date: result.extraction.document_date, total_amount: result.extraction.total_amount, currency: result.extraction.currency, extraction_status: "completed", extraction_data: result.extraction } as VaultDocument : item));
      setReviewing(doc.id);
      setPdfPasswords(old=>({...old,[doc.id]:""}));
      setMessage(`Extracted candidate details from ${doc.original_filename}. Check the values, warnings and evidence below before adding draft entries.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Extraction failed."); }
    finally { setExtracting(null); }
  }

  async function extractAllPending(){
    const supported=["application/pdf","image/jpeg","image/png","image/webp","text/csv","text/plain"];
    const work=documents.filter(d=>supported.includes(d.mime_type)&&(d.extraction_status!=="completed"||!linked.has(d.id)));
    if(!work.length){setMessage("All supported documents have already been extracted and linked to the ledger. Review the draft transactions or generate monthly PDFs.");return;}
    setBulkExtracting(true);let extractedCount=0;let linkedCount=0;const failures:string[]=[];
    try{
      for(let index=0;index<work.length;index++){
        const doc=work[index];setMessage("Preparing "+doc.original_filename+" ("+(index+1)+"/"+work.length+")");
        try{
          let readyDoc=doc;
          if(doc.extraction_status!=="completed"||!doc.extraction_data){
            const response=await fetch("/api/documents/"+doc.id+"/extract",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:pdfPasswords[doc.id]??""})});
            const result=await response.json();
            if(!response.ok)throw new Error(result.error??"Extraction failed.");
            const extraction=result.extraction as Record<string,unknown>;
            readyDoc={...doc,kind:extraction.document_type,vendor_name:extraction.vendor_name,document_date:extraction.document_date,total_amount:extraction.total_amount,currency:extraction.currency,extraction_status:"completed",extraction_data:extraction} as VaultDocument;
            setDocuments(old=>old.map(item=>item.id===doc.id?readyDoc:item));
            setPdfPasswords(old=>({...old,[doc.id]:""}));
            extractedCount++;
          }
          if(!linked.has(doc.id)){
            const added=await addToLedger(readyDoc);
            if(!added)throw new Error("Extraction is complete, but its transactions could not be linked. Open Review for details.");
            linkedCount++;
          }
        }catch(error){
          failures.push(doc.original_filename+": "+(error instanceof Error?error.message:"Processing failed."));
        }
      }
      setMessage("Finished preparing "+work.length+" document(s): "+extractedCount+" newly extracted, "+linkedCount+" linked to the ledger as unverified drafts."+(failures.length?" Issues: "+failures.slice(0,5).join("; "):"")+" Review draft entries before verifying them.");
    }finally{setBulkExtracting(false);}
  }
  async function generateMonthlyReports(){
    setGeneratingReports(true);setMessage("");
    try{
      const supabase=createClient();
      const {data:rows,error}=await supabase.from("financial_transactions").select("transaction_date,currency").eq("workspace_id",workspaceId).eq("currency",baseCurrency).order("transaction_date",{ascending:true}).limit(5000);
      if(error)throw new Error("Could not load ledger months. "+error.message);
      const months=[...new Set((rows??[]).map(row=>String(row.transaction_date).slice(0,7)).filter(month=>/^\d{4}-(0[1-9]|1[0-2])$/.test(month)))].sort();
      if(!months.length){setMessage("No transactions in "+baseCurrency+" are available for monthly reports yet. Check the Transactions page.");return;}
      let completed=0;const failures:string[]=[];
      for(const month of months){
        setMessage("Generating "+month+" report…");
        const response=await fetch("/api/reports/pdf",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({month})});
        const result=await response.json();
        if(!response.ok){failures.push(month+": "+(result.error??"Report generation failed."));continue;}
        completed++;
      }
      setMessage("Created "+completed+" of "+months.length+" monthly PDF report(s) in "+baseCurrency+"."+ (failures.length?" Issues: "+failures.join("; "):" Open Monthly reports to view the archive."));
    }catch(error){setMessage(error instanceof Error?error.message:"Could not generate monthly reports.");}
    finally{setGeneratingReports(false);}
  }

  async function addToLedger(doc: VaultDocument): Promise<boolean> {
    const extraction = doc.extraction_data as Record<string, unknown> | null;
    if (!extraction) { setMessage("Run extraction first, or enter this transaction manually."); return false; }
    const supabase = createClient();
    const statementRows = Array.isArray(extraction.transactions) ? extraction.transactions as Record<string, unknown>[] : [];
    if (statementRows.length) {
      const dates=statementRows.map(row=>String(row.transaction_date)).sort();
      const currencies=[...new Set(statementRows.map(row=>String(row.currency)))];
      const {data:existing,error:existingError}=await supabase.from("financial_transactions").select("id,transaction_date,description,amount,currency").eq("workspace_id",workspaceId).gte("transaction_date",dates[0]).lte("transaction_date",dates[dates.length-1]).in("currency",currencies).limit(3000);
      if(existingError){setMessage("Could not check for matching ledger entries. Please try again.");return false;}
      const normalize=(value:unknown)=>String(value??"").toLowerCase().replace(/[^a-z0-9]/g,"");
      const entries = statementRows.map(row => {
        const match=(existing??[]).find(t=>t.transaction_date===row.transaction_date&&t.currency===row.currency&&toMoneyUnits(t.amount)===toMoneyUnits(String(row.amount))&&normalize(t.description)===normalize(row.description));
        return {
          workspace_id: workspaceId,
          created_by: userId,
          document_id: doc.id,
          project_id: doc.project_id??null,
          kind: row.kind,
          transaction_date: row.transaction_date,
          description: String(row.description).slice(0,180),
          amount: row.amount,
          currency: row.currency,
          category: typeof row.category === "string" ? row.category : null,
          account_label: null,
          is_internal_transfer: row.kind === "transfer",
          review_status: "needs_review",
          source_fingerprint: [doc.id,row.transaction_date,String(row.amount),String(row.currency).toUpperCase(),normalize(row.description)].join("|"),
          source_data: { statement_reference: row.reference ?? null, extraction_confidence: extraction.confidence, possible_duplicate_of: match?.id ?? null },
        };
      });
      const { error } = await supabase.from("financial_transactions").upsert(entries,{onConflict:"workspace_id,source_fingerprint",ignoreDuplicates:true});
      if (error) { setMessage(error.message); return false; }
      const duplicateCount=entries.filter(entry=>typeof entry.source_data.possible_duplicate_of==="string").length;
      setLinked(old => new Set([...old, doc.id]));
      setMessage(statementRows.length + " draft transactions added from the statement. " + duplicateCount + " possible duplicate(s) were flagged for review. Check each entry before verifying it.");
      return true;
    }
    const amount = extraction.total_amount;
    const date = extraction.document_date;
    const transactionKind = extraction.transaction_type;
    if (typeof amount !== "string" || !/^\d+(\.\d{1,4})?$/.test(amount) || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !["income","expense","refund","fee","transfer","adjustment"].includes(String(transactionKind)) || typeof doc.currency !== "string") {
      setMessage("The extraction does not contain a clear amount, date, currency and transaction type. Enter it manually in the ledger."); return false;
    }
    const description=String(extraction.description || doc.vendor_name || doc.original_filename).slice(0,180);
    const {data:possibleMatches,error:matchError}=await supabase.from("financial_transactions").select("id,description").eq("workspace_id",workspaceId).eq("transaction_date",date).eq("amount",amount).eq("currency",doc.currency).limit(100);
    if(matchError){setMessage("Could not check for matching ledger entries. Please try again.");return false;}
    const normalize=(value:unknown)=>String(value??"").toLowerCase().replace(/[^a-z0-9]/g,"");
    const duplicate=(possibleMatches??[]).find(row=>normalize(row.description)===normalize(description));
    const { error } = await supabase.from("financial_transactions").insert({ workspace_id: workspaceId, created_by: userId, document_id: doc.id, project_id:doc.project_id??null, kind: transactionKind, transaction_date: date, description, counterparty: doc.vendor_name, amount, currency: doc.currency, category: typeof extraction.category === "string" ? extraction.category : null, review_status: "needs_review", source_fingerprint:[doc.id,date,String(amount),doc.currency.toUpperCase(),normalize(description)].join("|"), source_data:{extraction_confidence:extraction.confidence,possible_duplicate_of:duplicate?.id??null} });
    if (error) { setMessage(error.message); return false; }
    setLinked(old => new Set([...old, doc.id])); setMessage(duplicate?"Draft transaction added and flagged as a possible duplicate. Compare the source records before verifying it.":"Draft transaction added to the ledger. It remains unverified until you review it.");
    return true;
  }

  async function markReviewed(doc: VaultDocument) {
    const supabase=createClient();const {error}=await supabase.from("documents").update({review_status:"verified"}).eq("id",doc.id).eq("workspace_id",workspaceId);
    if(error){setMessage(error.message);return;}setDocuments(old=>old.map(item=>item.id===doc.id?{...item,review_status:"verified"}:item));setMessage("Document marked reviewed. This does not automatically verify its extracted financial values.");
  }

  async function openDocument(doc: VaultDocument) {
    const supabase = createClient();
    const { data, error } = await supabase.storage.from("billora-documents").createSignedUrl(doc.storage_path, 60);
    if (error || !data?.signedUrl) { setMessage("Could not create a secure preview link. Check your access and try again."); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function download(doc: VaultDocument) {
    const supabase = createClient();
    const { data, error } = await supabase.storage.from("billora-documents").createSignedUrl(doc.storage_path, 60, { download: doc.original_filename });
    if (error || !data?.signedUrl) { setMessage("Could not create a secure download link. Check your access and try again."); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="min-h-screen bg-[#f6f8f5]">
      <header className="flex items-center justify-between border-b border-[#e8ede8] bg-white px-5 py-4 md:px-9">
        <Link href="/dashboard" className="flex items-center gap-3 text-lg font-semibold tracking-tight text-[#183b2c]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6f1e9] text-[#2f765b]">B</span>billora</Link>
        <Link href="/dashboard" className="text-xs font-semibold text-[#47775a] hover:underline">← Overview</Link>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-9 md:py-12">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="mb-2 text-[11px] font-bold uppercase tracking-[.18em] text-[#6c8b75]">YOUR PRIVATE ARCHIVE</p><h1 className="text-3xl font-semibold tracking-tight text-[#1c2b23]">Document vault</h1><p className="mt-2 text-sm text-[#7d8981]">Download financial PDFs and attachments from your email, then upload them here. Billora organises the files and extracts dates and transaction details for your review.</p></div>
          <div className="flex items-center gap-2 rounded-xl border border-[#dfe9df] bg-white px-3 py-2 text-[11px] text-[#54725d]"><ShieldCheck size={15}/> Private workspace storage</div>
        </div>
        <section className="mb-6 rounded-2xl border border-dashed border-[#b9cdbd] bg-white p-6 md:p-8">
          <div className="mx-auto flex max-w-xl flex-col items-center text-center">
            <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#edf5ee] text-[#438263]"><Upload size={21}/></div>
            <h2 className="text-base font-semibold text-[#26382d]">Upload financial documents</h2>
            <p className="mt-1 text-xs leading-5 text-[#87938a]">Upload multiple PDFs or TXT email exports at once · up to 25 MB per file. Extracted transactions are reviewed in the ledger; monthly PDFs can be generated once records are available.</p>
            <div className="mt-4 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
              <select disabled={!canEdit} value={projectId} onChange={e=>setProjectId(e.target.value)} className="h-10 rounded-xl border border-[#e3e9e2] bg-white px-3 text-xs text-[#526157] outline-none"><option value="">Company-wide document</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><select disabled={!canEdit} value={kind} onChange={(e) => setKind(e.target.value as VaultDocument["kind"])} className="h-10 rounded-xl border border-[#e3e9e2] bg-white px-3 text-xs text-[#526157] outline-none"><option value="other">Document type</option><option value="receipt">Receipt</option><option value="invoice">Invoice</option><option value="bank_statement">Bank statement</option><option value="bill">Bill</option><option value="contract">Contract</option></select>
              <button onClick={() => inputRef.current?.click()} disabled={busy||!canEdit} className="flex h-10 items-center gap-2 rounded-xl bg-[#2f765b] px-4 text-xs font-semibold text-white hover:bg-[#245f48] disabled:opacity-60"><Upload size={14}/>{busy ? "Uploading…" : "Choose files"}</button>
              <button onClick={() => cameraRef.current?.click()} disabled={busy||!canEdit} className="flex h-10 items-center gap-2 rounded-xl border border-[#dfe9df] px-4 text-xs font-semibold text-[#45684f] sm:hidden">Take photo</button>
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => upload(e.target.files?.[0])}/>
              <input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.csv,.txt,.xls,.xlsx" multiple className="hidden" onChange={(e) => uploadMany(Array.from(e.target.files ?? []))}/>
            </div>
          </div>
          {!canEdit&&<p className="mx-auto mt-4 max-w-xl text-center text-[10px] text-[#89948c]">Read-only workspace access. You can search and open documents, but cannot upload, extract or add ledger entries.</p>}
          {message && <p role="status" className="mx-auto mt-4 max-w-xl rounded-xl bg-[#f0f6f0] px-4 py-3 text-center text-xs text-[#45684f]">{message}</p>}
        </section>
        <section className="overflow-hidden rounded-2xl border border-[#e8ede8] bg-white">
          <div className="flex flex-col justify-between gap-3 border-b border-[#edf0ec] p-4 sm:flex-row sm:items-center md:px-5">
            <div><h2 className="text-sm font-semibold text-[#26382d]">Stored documents</h2><p className="mt-1 text-[11px] text-[#89948c]">{filtered.length} of {documents.length} files shown</p></div><div className="flex flex-wrap gap-2">{canEdit&&<button onClick={generateMonthlyReports} disabled={generatingReports||bulkExtracting} className="h-9 rounded-xl border border-[#dfe9df] bg-white px-3 text-[10px] font-semibold text-[#45684f] disabled:opacity-50">{generatingReports?"Generating reports…":"Generate monthly PDFs"}</button>}{canEdit&&<button onClick={extractAllPending} disabled={bulkExtracting||Boolean(extracting)} className="h-9 rounded-xl bg-[#2f765b] px-3 text-[10px] font-semibold text-white disabled:opacity-50">{bulkExtracting?"Processing batch…":"Read all pending & prepare drafts"}</button>}<Link href="/reports" className="flex h-9 items-center rounded-xl px-3 text-[10px] font-semibold text-[#45684f] hover:bg-[#f0f6f0]">View reports</Link></div>
            <div className="flex flex-wrap items-center gap-2"><label className="flex h-9 items-center gap-2 rounded-xl border border-[#e5ebe4] px-3 text-[#8a958d]"><Search size={14}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, vendor, amount…" className="w-40 bg-transparent text-xs text-[#34483c] outline-none placeholder:text-[#a3aca6] sm:w-48"/></label><select aria-label="Filter document type" value={kindFilter} onChange={e=>setKindFilter(e.target.value as "all"|VaultDocument["kind"])} className="h-9 rounded-xl border border-[#e5ebe4] bg-white px-2 text-[10px] text-[#526157]"><option value="all">All types</option><option value="receipt">Receipts</option><option value="invoice">Invoices</option><option value="bank_statement">Statements</option><option value="bill">Bills</option><option value="contract">Contracts</option><option value="other">Other</option></select><input aria-label="Filter by month" type="month" value={monthFilter} onChange={e=>setMonthFilter(e.target.value)} className="h-9 rounded-xl border border-[#e5ebe4] bg-white px-2 text-[10px] text-[#526157]"/></div>
          </div>
          {filtered.length ? <div className="divide-y divide-[#f0f2ef]">{filtered.map((doc) => {
            const extraction = doc.extraction_data ?? {};
            const extractedRows = Array.isArray(extraction.transactions) ? extraction.transactions as Record<string, unknown>[] : [];
            const warnings = Array.isArray(extraction.warnings) ? extraction.warnings.filter((v): v is string => typeof v === "string") : [];
            const evidence = Array.isArray(extraction.evidence) ? extraction.evidence as {field?:string;quote?:string;page?:number|null}[] : [];
            const confidence = typeof extraction.confidence === "number" ? Math.round(extraction.confidence * 100) : null;
            const extractedAmount = typeof extraction.total_amount === "string" ? extraction.total_amount : null;
            const extractedCurrency = typeof extraction.currency === "string" ? extraction.currency : null;
            return <div key={doc.id}>
              <div className="flex items-center gap-3 px-4 py-4 md:px-5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f0f5f0] text-[#588068]"><FileText size={18}/></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#33463a]">{doc.original_filename}</p>
                  <p className="mt-1 text-[10px] text-[#8a958d]">{kindLabels[doc.kind]} · {formatBytes(doc.size_bytes)} · {doc.document_date??new Date(doc.created_at).toLocaleDateString()}{doc.vendor_name ? " · "+doc.vendor_name : ""}{doc.total_amount !== null && doc.currency ? " · "+formatMoneyUnits(toMoneyUnits(doc.total_amount),doc.currency) : ""}</p>
                  {doc.extraction_status === "failed" && doc.extraction_error && <p className="mt-1 text-[10px] text-[#a26d65]">{doc.extraction_error}</p>}
                </div>
                <span title="This status applies to the source document only, not its ledger transactions." className="hidden rounded-lg bg-[#fff7e8] px-2 py-1 text-[9px] font-semibold text-[#98743b] sm:inline">{doc.review_status === "needs_review" ? "Needs document review" : doc.review_status === "verified" ? "Document reviewed" : "Document rejected"}</span>
                <div className="flex shrink-0 items-center gap-1">
                  {canEdit&&doc.extraction_status === "completed" ? <button onClick={() => setReviewing(reviewing === doc.id ? null : doc.id)} title="Review extracted details" className="flex h-9 items-center gap-1 rounded-lg px-2 text-[10px] font-semibold text-[#438263] hover:bg-[#edf5ee]"><Eye size={13}/><span className="hidden sm:inline">Review</span><ChevronDown size={12}/></button> : canEdit ? <button onClick={() => extract(doc)} disabled={extracting===doc.id} title="Extract financial details" className="flex h-9 items-center gap-1 rounded-lg px-2 text-[10px] font-semibold text-[#438263] hover:bg-[#edf5ee] disabled:opacity-50"><Sparkles size={13}/>{extracting===doc.id?"Working…":"Extract"}</button> : null}
                  
                  {linked.has(doc.id)&&<span className="hidden text-[9px] text-[#438263] sm:inline">In ledger</span>}
                  {canEdit&&doc.review_status==="needs_review"&&<button onClick={()=>markReviewed(doc)} title="Mark document reviewed" className="grid h-9 w-9 place-items-center rounded-lg text-[#438263] hover:bg-[#edf5ee]"><Check size={14}/></button>}
                  <button onClick={() => openDocument(doc)} aria-label={`Preview ${doc.original_filename}`} title="Preview" className="grid h-9 w-9 place-items-center rounded-xl text-[#668271] hover:bg-[#f1f6f1]"><Eye size={15}/></button><button onClick={() => download(doc)} aria-label={`Download ${doc.original_filename}`} title="Download" className="grid h-9 w-9 place-items-center rounded-xl text-[#668271] hover:bg-[#f1f6f1]"><ArrowDownToLine size={16}/></button>
                </div>
              </div>
              {canEdit&&doc.mime_type==="application/pdf"&&doc.extraction_status==="failed"&&/password/i.test(doc.extraction_error??"")&&<div className="border-t border-[#edf1ec] bg-[#fffdf7] px-4 py-4 md:px-6"><p className="mb-2 text-xs font-semibold text-[#725a2f]">This PDF needs its opening password</p><div className="flex flex-col gap-2 sm:flex-row"><input type="password" autoComplete="off" value={pdfPasswords[doc.id]??""} onChange={e=>setPdfPasswords(old=>({...old,[doc.id]:e.target.value}))} placeholder="Enter PDF password" className="h-10 min-w-0 flex-1 rounded-lg border border-[#e7dfcb] bg-white px-3 text-sm outline-none focus:border-[#b79a60]"/><button onClick={()=>extract(doc)} disabled={extracting===doc.id||!(pdfPasswords[doc.id]??"").length} className="h-10 rounded-lg bg-[#2f765b] px-4 text-xs font-semibold text-white disabled:opacity-50">{extracting===doc.id?"Unlocking…":"Unlock & extract"}</button></div><p className="mt-2 text-[10px] text-[#8b8069]">The password is sent only for this extraction request. It is not saved in the database.</p></div>}
              {reviewing === doc.id && doc.extraction_status === "completed" && <div className="border-t border-[#edf1ec] bg-[#fbfcfa] px-4 py-5 md:px-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-semibold text-[#33463a]">Extraction review</p><p className="mt-1 text-[10px] text-[#89948c]">AI suggestions only — check the source document before creating ledger entries.</p></div>{confidence !== null && <span className="rounded-lg bg-[#edf5ee] px-2.5 py-1.5 text-[10px] font-semibold text-[#438263]">{confidence}% model confidence</span>}</div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[["Document type",String(extraction.document_type ?? kindLabels[doc.kind])],["Transaction type",String(extraction.transaction_type ?? "Not identified")],["Counterparty",doc.vendor_name ?? "Not identified"],["Document date",doc.document_date ?? "Not identified"],["Statement period",extraction.statement_period_start && extraction.statement_period_end ? String(extraction.statement_period_start)+" to "+String(extraction.statement_period_end) : "Not identified"],["Due date",String(extraction.due_date ?? "Not identified")],["Invoice number",String(extraction.invoice_number ?? "Not identified")],["Subtotal",extraction.subtotal && extractedCurrency ? String(extraction.subtotal)+" "+extractedCurrency : "Not identified"],["Tax",extraction.tax_amount && extractedCurrency ? String(extraction.tax_amount)+" "+extractedCurrency : "Not identified"],["Category",String(extraction.category ?? "Not identified")],["Total",extractedAmount && extractedCurrency ? extractedAmount+" "+extractedCurrency : "Not identified"]].map(([label,value])=><div key={label} className="rounded-xl border border-[#e8eee7] bg-white p-3"><p className="text-[9px] font-semibold uppercase tracking-wide text-[#98a49b]">{label}</p><p className="mt-1 break-words text-xs font-semibold text-[#3b5142]">{value}</p></div>)}
                </div>
                {typeof extraction.description === "string" && <p className="mt-3 text-xs leading-5 text-[#66766b]">{extraction.description}</p>}
                {warnings.length > 0 && <div className="mt-3 rounded-xl border border-[#eadfbe] bg-[#fffaf0] p-3"><p className="text-[10px] font-semibold text-[#806b3f]">Please check these warnings</p><ul className="mt-2 list-disc space-y-1 pl-4 text-[10px] leading-5 text-[#806b3f]">{warnings.map((warning,i)=><li key={i}>{warning}</li>)}</ul></div>}
                {evidence.length > 0 && <div className="mt-3 rounded-xl border border-[#e8eee7] bg-white p-3"><p className="text-[10px] font-semibold text-[#53645a]">Source evidence</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{evidence.slice(0,8).map((item,i)=><div key={i} className="rounded-lg bg-[#f7f9f6] p-2"><p className="text-[9px] font-semibold text-[#668271]">{item.field ?? "Extracted field"}{item.page ? " · page "+item.page : ""}</p><p className="mt-1 text-[10px] leading-4 text-[#718078]">“{item.quote ?? "No quote supplied"}”</p></div>)}</div></div>}
                {extractedRows.length > 0 && <div className="mt-3 overflow-hidden rounded-xl border border-[#e8eee7] bg-white"><div className="border-b border-[#edf1ec] px-3 py-2"><p className="text-[10px] font-semibold text-[#53645a]">Statement transactions · {extractedRows.length} proposed rows</p></div><div className="divide-y divide-[#f0f2ef]">{extractedRows.slice(0,12).map((row,i)=><div key={i} className="flex flex-wrap items-center gap-2 px-3 py-2 text-[10px]"><span className="text-[#89948c]">{String(row.transaction_date ?? "")}</span><span className="min-w-0 flex-1 text-[#53645a]">{String(row.description ?? "")}</span><span className="font-semibold text-[#33463a]">{String(row.amount ?? "")} {String(row.currency ?? "")}</span><span className="rounded bg-[#f4f6f3] px-2 py-1 text-[#7a887e]">{String(row.kind ?? "")}</span></div>)}</div>{extractedRows.length>12&&<p className="px-3 py-2 text-[9px] text-[#89948c]">Showing first 12 rows. All proposed rows are added as unverified drafts.</p>}</div>}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-[10px] text-[#89948c]">Document review and transaction verification are separate. Nothing is marked verified by this extraction.</p>{canEdit&&!linked.has(doc.id)&&<button onClick={()=>addToLedger(doc)} className="h-9 rounded-xl bg-[#2f765b] px-4 text-[10px] font-semibold text-white hover:bg-[#245f48]">Add {extractedRows.length ? extractedRows.length+" draft transactions" : "draft transaction"} to ledger</button>}</div>
              </div>}
            </div>;
          })}</div> : <div className="flex flex-col items-center px-6 py-14 text-center"><FolderOpen size={27} className="mb-3 text-[#9aaca0]"/><p className="text-sm font-semibold text-[#53645a]">{query || kindFilter!=="all" || monthFilter ? "No matching documents" : "Your vault is ready"}</p><p className="mt-1 text-xs text-[#98a39b]">{query || kindFilter!=="all" || monthFilter ? "Adjust your search or filters." : "Upload your first receipt, invoice or statement to get started."}</p></div>}
        </section>
        <p className="mt-5 text-center text-[10px] leading-5 text-[#98a39b]">Billora does not access your email inbox. Download the attachments you want to analyse and upload them here. Original files are stored securely in your private workspace. Clicking Extract sends that selected file to your configured Gemini provider for processing. Extracted financial details still require review before they are used in reports.</p>
      </div>
    </main>
  );
}
