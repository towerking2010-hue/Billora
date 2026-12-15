import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { jsPDF } from "jspdf";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentWorkspace } from "@/lib/workspaces/current";

export const runtime="nodejs";
const SCALE=10000n;
function units(value:number|string){const [whole,frac=""]=String(value).split(".");return BigInt(whole||"0")*SCALE+BigInt((frac+"0000").slice(0,4));}
function decimal(value:bigint){const sign=value<0n?"-":"";const n=value<0n?-value:value;return sign+(n/SCALE).toString()+"."+(n%SCALE).toString().padStart(4,"0");}
function dateRange(month:string){const start=month+"-01";const end=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).toISOString().slice(0,10);return {start,end};}
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)return NextResponse.json({error:"Workspace not found"},{status:404});
 if(workspace.role==="viewer")return NextResponse.json({error:"Your workspace role is read-only. Ask an owner or admin to create reports."},{status:403});
 const body=await request.json().catch(()=>null);const month=body?.month;const startDate=body?.startDate;const endDate=body?.endDate;
 let start:string,end:string,periodLabel:string;
 if(typeof month==="string"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(month)){({start,end}=dateRange(month));periodLabel="Monthly financial report";}
 else if(typeof startDate==="string"&&typeof endDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(startDate)&&/^\d{4}-\d{2}-\d{2}$/.test(endDate)&&startDate<=endDate){start=startDate;end=endDate;periodLabel="Custom date-range financial report";}
 else return NextResponse.json({error:"Choose a valid month or date range."},{status:400});
 const {data:records,error:recordsError}=await supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,is_internal_transfer,document_id,project_id").eq("workspace_id",workspace.id).gte("transaction_date",start).lte("transaction_date",end).order("transaction_date",{ascending:true}).limit(5000);
 if(recordsError)return NextResponse.json({error:"Could not load transactions for this report."},{status:500});
 const {data:emailEvidence,error:emailError}=await supabase.from("email_imports").select("id,gmail_message_id,email_subject,sender,snippet,message_date,attachment_count,import_status").eq("workspace_id",workspace.id).gte("message_date",start+"T00:00:00.000Z").lte("message_date",end+"T23:59:59.999Z").order("message_date",{ascending:true}).limit(500);
 if(emailError)return NextResponse.json({error:"Could not load imported email evidence for this report."},{status:500});
 const rows=records??[];const monthlyEmails=emailEvidence??[];const verified=rows.filter(r=>r.review_status==="verified");const pending=rows.filter(r=>r.review_status==="needs_review");const rejected=rows.filter(r=>r.review_status==="rejected");const scoped=verified.filter(r=>r.currency===workspace.base_currency);
 if(rows.length===0&&monthlyEmails.length===0)return NextResponse.json({error:"There are no transactions or imported email records in this period to include in a report."},{status:409});
 const isDraft=scoped.length===0;
 const totals=scoped.reduce((a,r)=>{if(r.is_internal_transfer||r.kind==="transfer")return a;const amount=units(r.amount);if(r.kind==="income")a.income+=amount;if(r.kind==="expense"||r.kind==="fee")a.expenses+=amount;if(r.kind==="refund")a.expenses-=amount;return a;},{income:0n,expenses:0n});
 const categories=new Map<string,bigint>();scoped.forEach(r=>{if(r.is_internal_transfer||!["expense","fee","refund"].includes(r.kind))return;const name=r.category||"Uncategorized";const amount=units(r.amount)*(r.kind==="refund"?-1n:1n);categories.set(name,(categories.get(name)??0n)+amount);});
 const {data:previous,error:previousError}=await supabase.from("monthly_reports").select("report_version").eq("workspace_id",workspace.id).eq("period_start",start).eq("period_end",end).eq("currency",workspace.base_currency).order("report_version",{ascending:false}).limit(1);
 if(previousError){console.error("Monthly report version lookup failed:",previousError.code,previousError.message,previousError.details);return NextResponse.json({error:"Could not determine report version. Please retry; if this continues, contact the workspace administrator."},{status:500});}
 const version=(previous?.[0]?.report_version??0)+1;
 const admin=createAdminClient();const filename=`Billora Financial Report ${start} to ${end} v${version}.pdf`;
 try{
  const pdf=new jsPDF({unit:"mm",format:"a4"});let y=20;const left=18;const width=174;
  const add=(text:string,size=10,bold=false,color=[42,62,49])=>{pdf.setFont("helvetica",bold?"bold":"normal");pdf.setFontSize(size);pdf.setTextColor(color[0],color[1],color[2]);const lines=pdf.splitTextToSize(text,width);if(y+lines.length*(size*0.45)>278){pdf.addPage();y=20;}pdf.text(lines,left,y);y+=lines.length*(size*0.45)+3;};
  add("billora",22,true,[40,91,67]);add(periodLabel,16,true);add(workspace.name,11);add(`Period: ${start} to ${end}   |   Currency: ${workspace.base_currency}`,9,false,[105,120,109]);y+=3;
  add(isDraft?"DRAFT — UNVERIFIED FINANCIAL RECORDS":"EXECUTIVE SUMMARY",10,true,isDraft?[155,105,45]:[47,118,91]);
  if(isDraft){add("No transaction has been verified for this period. Financial totals are intentionally withheld until each transaction is checked against its source document.",10,true,[125,91,48]);}
  else {add("Verified income: "+decimal(totals.income),11,true);add("Net expenses: "+decimal(totals.expenses),11,true);add("Net cash flow: "+decimal(totals.income-totals.expenses),13,true,[40,91,67]);}
  add(`Records in period: ${rows.length} | Verified: ${verified.length} | Needs review: ${pending.length} | Rejected: ${rejected.length}`,9);
  add("Methodology: only verified records in the workspace currency are included in headline totals. Internal transfers are excluded. Other currencies are not converted. Imported email records below are supporting evidence only and are not counted as transactions. This is a management report, not an audited statement or tax advice.",8,false,[105,120,109]);
  y+=4;add("IMPORTED FINANCIAL EMAIL EVIDENCE",10,true,[47,118,91]);
  add("Imported messages in this period: "+monthlyEmails.length+(monthlyEmails.length===500?" or more (display capped at 500)":"")+". Email content and attachments remain unverified until reviewed; no financial amounts are inferred from email snippets.",8,false,[105,120,109]);
  if(monthlyEmails.length===0)add("No matching Gmail messages have been imported for this period.",8);
  else for(const email of monthlyEmails){const date=email.message_date?new Date(email.message_date).toISOString().slice(0,10):"Date unavailable";add(date+" | "+(email.email_subject||"(no subject)")+" | "+(email.sender||"Unknown sender")+" | "+Number(email.attachment_count??0)+" attachment(s) | "+email.import_status,7,false,[65,80,70]);}
  const byCurrency=new Map<string,{income:bigint;expenses:bigint}>();for(const row of verified){if(row.is_internal_transfer||row.kind==="transfer")continue;const item=byCurrency.get(row.currency)??{income:0n,expenses:0n};const value=units(row.amount);if(row.kind==="income")item.income+=value;if(row.kind==="expense"||row.kind==="fee")item.expenses+=value;if(row.kind==="refund")item.expenses-=value;byCurrency.set(row.currency,item);}if(byCurrency.size){y+=2;add("VERIFIED TOTALS BY ORIGINAL CURRENCY",10,true,[47,118,91]);for(const [code,item] of byCurrency)add(code+": income "+decimal(item.income)+" | net expenses "+decimal(item.expenses),8,false,[65,80,70]);}y+=4;
  add("EXPENSE CATEGORIES",10,true,[47,118,91]);
  if(categories.size===0)add("No verified expenses for this period.",9);else for(const [name,value] of [...categories.entries()].sort((a,b)=>a[1]>b[1]?-1:1))add(name+": "+decimal(value),9);
  y+=4;add("TRANSACTION DETAIL",10,true,[47,118,91]);
  for(const r of rows){const line=`${r.transaction_date} | ${r.description} | ${r.kind} | ${r.amount} ${r.currency} | ${r.review_status} | source document: ${r.document_id??"not linked"}`;add(line,8,false,[65,80,70]);}
  add("Evidence linkage: "+scoped.filter(r=>r.document_id).length+" of "+scoped.length+" included records link to a stored source document.",8,false,[105,120,109]);
  const buffer=Buffer.from(pdf.output("arraybuffer"));const sha256=createHash("sha256").update(buffer).digest("hex");const id=crypto.randomUUID();const storagePath=workspace.id+"/"+id+".pdf";
  const {error:uploadError}=await admin.storage.from("billora-documents").upload(storagePath,buffer,{contentType:"application/pdf",upsert:false});if(uploadError)throw uploadError;
  const {data:document,error:documentError}=await admin.from("documents").insert({workspace_id:workspace.id,uploaded_by:user.id,kind:"other",original_filename:filename,storage_path:storagePath,mime_type:"application/pdf",size_bytes:buffer.length,sha256,document_date:start,vendor_name:"Billora",review_status:isDraft?"needs_review":"verified",source_type:"import",source_reference:"financial-report:"+start+":"+end+":"+version,extraction_data:{report_period_start:start,report_period_end:end,report_version:version,draft:isDraft,verified_transaction_count:scoped.length,pending_transaction_count:pending.length}}).select("id").single();
  if(documentError){await admin.storage.from("billora-documents").remove([storagePath]);throw documentError;}
  const {error:reportError}=await admin.from("monthly_reports").insert({workspace_id:workspace.id,created_by:user.id,period_start:start,period_end:end,currency:workspace.base_currency,report_version:version,pdf_document_id:document.id,methodology:{verified_only:true,excluded_internal_transfers:true,no_fx_conversion:true,draft:isDraft,totals_withheld_until_verified:isDraft},totals:{income:decimal(totals.income),expenses:decimal(totals.expenses),net_cash_flow:decimal(totals.income-totals.expenses)},report_data:{draft:isDraft,transaction_ids:scoped.map(r=>r.id),pending_transaction_ids:pending.map(r=>r.id),rejected_transaction_ids:rejected.map(r=>r.id),imported_email_ids:monthlyEmails.map(e=>e.id),email_evidence_count:monthlyEmails.length,email_evidence_display_capped:monthlyEmails.length===500,currency_breakdown:[...new Set(verified.map(r=>r.currency))],category_totals:Object.fromEntries([...categories].map(([k,v])=>[k,decimal(v)]))}});
  if(reportError){await admin.from("documents").delete().eq("id",document.id);await admin.storage.from("billora-documents").remove([storagePath]);throw reportError;}
  return NextResponse.json({ok:true,documentId:document.id,filename,version});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not generate PDF report."},{status:500});}
}
