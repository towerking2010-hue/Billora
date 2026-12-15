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
  const pdf=new jsPDF({unit:"mm",format:"a4"});
  const pageW=210,pageH=297,left=16,right=16,contentW=pageW-left-right;
  const ink=[31,48,40],muted=[105,119,110],green=[39,105,72],pale=[239,246,240],line=[222,231,224],amber=[166,111,42],red=[166,76,68];
  let y=0,page=1;
  const money=(value:bigint)=>{const n=Number(value)/10000;return new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);};
  const fmt=(value:bigint)=>workspace.base_currency+" "+money(value);
  const setText=(size:number,bold=false,color=ink)=>{pdf.setFont("helvetica",bold?"bold":"normal");pdf.setFontSize(size);pdf.setTextColor(color[0],color[1],color[2]);};
  const rounded=(x:number,top:number,w:number,h:number,fill:number[],stroke?:number[])=>{pdf.setFillColor(fill[0],fill[1],fill[2]);if(stroke)pdf.setDrawColor(stroke[0],stroke[1],stroke[2]);pdf.roundedRect(x,top,w,h,3,3,stroke?"FD":"F");};
  const wrapped=(value:string,x:number,top:number,maxW:number,size=9,color=ink,bold=false)=>{setText(size,bold,color);const lines=pdf.splitTextToSize(value,maxW);pdf.text(lines,x,top);return lines.length*size*0.43;};
  const pageHeader=(continued=false)=>{pdf.setFillColor(25,67,47);pdf.rect(0,0,pageW,35,"F");setText(19,true,[255,255,255]);pdf.text("billora",left,15);setText(8,false,[218,235,222]);pdf.text("FINANCIAL REPORT",left,22);setText(9,true,[255,255,255]);pdf.text(continued?"REPORT DETAILS":periodLabel.toUpperCase(),pageW-right,15,{align:"right"});setText(8,false,[218,235,222]);pdf.text(start+"  —  "+end,pageW-right,22,{align:"right"});y=43;};
  const footer=()=>{const pages=pdf.getNumberOfPages();for(let i=1;i<=pages;i++){pdf.setPage(i);pdf.setDrawColor(line[0],line[1],line[2]);pdf.line(left,282,pageW-right,282);setText(7,false,muted);pdf.text("Private workspace report · Prepared by Billora",left,288);pdf.text("Page "+i+" of "+pages,pageW-right,288,{align:"right"});}};
  const nextPage=()=>{pdf.addPage();page++;pageHeader(true);};
  const ensure=(needed:number)=>{if(y+needed>274)nextPage();};
  const section=(title:string,subtitle?:string)=>{ensure(subtitle?17:11);y+=3;setText(11,true,green);pdf.text(title.toUpperCase(),left,y);y+=5;if(subtitle){const h=wrapped(subtitle,left,y,contentW,8,muted);y+=h+2;}pdf.setDrawColor(line[0],line[1],line[2]);pdf.line(left,y,pageW-right,y);y+=5;};
  const paragraph=(value:string,size=8,color=muted)=>{const h=wrapped(value,left,y,contentW,size,color);y+=h+3;};
  const card=(x:number,top:number,w:number,label:string,value:string,detail:string,accent:number[])=>{rounded(x,top,w,29,[249,251,249],line);pdf.setFillColor(accent[0],accent[1],accent[2]);pdf.roundedRect(x,top,2,29,1,1,"F");setText(7,true,muted);pdf.text(label.toUpperCase(),x+5,top+7);setText(12,true,ink);const val=pdf.splitTextToSize(value,w-10);pdf.text(val.slice(0,2),x+5,top+15);setText(7,false,muted);pdf.text(detail,x+5,top+25);};
  const statusColor=(status:string)=>status==="verified"?green:status==="rejected"?red:amber;
  pageHeader();
  setText(18,true,ink);pdf.text("Your money, made clearer.",left,y);y+=7;
  paragraph(workspace.name+"  ·  "+start+" to "+end+"  ·  "+workspace.base_currency,9,muted);
  const statusTitle=isDraft?"DRAFT REPORT · ACTION NEEDED":"FINANCIAL OVERVIEW";
  rounded(left,y,contentW,12,isDraft?[252,246,233]:pale,isDraft?[239,222,185]:line);
  setText(8,true,isDraft?amber:green);pdf.text(statusTitle,left+4,y+7.5);
  setText(7,false,muted);pdf.text(isDraft?"Headline totals are withheld until transactions are verified.":"Headline totals include verified transactions only.",pageW-right-4,y+7.5,{align:"right"});y+=18;
  if(isDraft){paragraph("This report is a review checklist, not a confirmed financial statement. Verify each transaction against its original document before relying on totals.",9,amber);}
  const gap=4,cw=(contentW-gap*2)/3;
  if(isDraft){
    card(left,y,cw,"Verified income","Not available","No verified base-currency records",amber);
    card(left+cw+gap,y,cw,"Verified expenses","Not available","No verified base-currency records",amber);
    card(left+(cw+gap)*2,y,cw,"Net cash flow","Not available","Review records to unlock totals",amber);
  }else{
    card(left,y,cw,"Verified income",fmt(totals.income),"Verified · "+workspace.base_currency,green);
    card(left+cw+gap,y,cw,"Net expenses",fmt(totals.expenses),"Refunds deducted",amber);
    card(left+(cw+gap)*2,y,cw,"Net cash flow",fmt(totals.income-totals.expenses),"Income minus net expenses",green);
  }
  y+=36;
  section("At a glance");
  const statW=(contentW-12)/4;
  const stats=[["All records",String(rows.length)],["Verified",String(verified.length)],["Needs review",String(pending.length)],["Rejected",String(rejected.length)]];
  stats.forEach((s,i)=>{const x=left+i*(statW+4);rounded(x,y,statW,18,[249,251,249],line);setText(7,false,muted);pdf.text(s[0],x+3,y+6);setText(12,true,ink);pdf.text(s[1],x+3,y+13.5);});y+=24;
  if(rows.length){const verifiedPct=Math.round(verified.length/rows.length*100);rounded(left,y,contentW,4,[235,239,235]);if(verifiedPct>0){pdf.setFillColor(green[0],green[1],green[2]);pdf.roundedRect(left,y,contentW*verifiedPct/100,4,2,2,"F");}y+=8;paragraph(verifiedPct+"% of records are marked verified. "+pending.length+" still need your review and "+rejected.length+" were rejected.",8,muted);}
  section("Spending by category","Based on verified expenses in "+workspace.base_currency+" only. Internal transfers are excluded.");
  const categoryEntries=[...categories.entries()].filter(([,v])=>v>0n).sort((a,b)=>a[1]>b[1]?-1:a[1]<b[1]?1:0);
  if(categoryEntries.length===0){paragraph("There are no verified expenses to chart for this period.",8);}
  else{
    const max=categoryEntries.reduce((m,[,v])=>v>m?v:m,0n);
    for(const [name,value] of categoryEntries.slice(0,8)){ensure(13);setText(8,true,ink);pdf.text(name,left,y+3);setText(8,false,muted);pdf.text(fmt(value),pageW-right,y+3,{align:"right"});y+=5;pdf.setFillColor(237,242,238);pdf.roundedRect(left,y,contentW,3,1.5,1.5,"F");const ratio=max>0n?Number(value*10000n/max)/10000:0;pdf.setFillColor(green[0],green[1],green[2]);pdf.roundedRect(left,y,Math.max(1,contentW*ratio),3,1.5,1.5,"F");y+=7;}
    if(categoryEntries.length>8)paragraph("Showing the 8 largest categories. The full category totals are included in the report data.",7);
  }
  section("Currency check","No exchange-rate conversion is applied. Amounts remain in their original currencies.");
  const byCurrency=new Map<string,{income:bigint;expenses:bigint;count:number}>();
  for(const row of verified){if(row.is_internal_transfer||row.kind==="transfer")continue;const item=byCurrency.get(row.currency)??{income:0n,expenses:0n,count:0};const value=units(row.amount);if(row.kind==="income")item.income+=value;if(row.kind==="expense"||row.kind==="fee")item.expenses+=value;if(row.kind==="refund")item.expenses-=value;item.count++;byCurrency.set(row.currency,item);}
  if(byCurrency.size===0)paragraph("No verified monetary activity is available yet.",8);
  else for(const [code,item] of byCurrency){ensure(13);rounded(left,y,contentW,12,[249,251,249],line);setText(9,true,ink);pdf.text(code,left+4,y+5);setText(8,false,muted);pdf.text("Income "+money(item.income)+"   ·   Net expenses "+money(item.expenses)+"   ·   "+item.count+" records",left+24,y+5);y+=16;}
  section("What this report means");
  paragraph("Only transactions marked verified and denominated in the workspace currency contribute to the headline figures. Transfers between your own accounts are excluded. Refunds reduce expenses. Other currencies are shown separately and are not converted. Imported email messages are supporting evidence only; their contents are not treated as confirmed transactions.",8,muted);
  paragraph("This is a management summary prepared from records in Billora. It is not an audited financial statement, tax filing, or professional accounting advice.",7,muted);
  section("Transaction register","Each row retains its review status so you can see what is confirmed and what still needs attention.");
  const colDate=left,colDesc=left+23,colAmount=left+123,colStatus=pageW-right-2;
  const drawTableHead=()=>{pdf.setFillColor(239,246,240);pdf.rect(left,y,contentW,8,"F");setText(7,true,green);pdf.text("DATE",colDate+2,y+5.3);pdf.text("DESCRIPTION",colDesc,y+5.3);pdf.text("AMOUNT",colAmount,y+5.3);pdf.text("STATUS",colStatus,y+5.3,{align:"right"});y+=10;};
  drawTableHead();
  for(const r of rows){
    const desc=[r.description,r.counterparty].filter(Boolean).join(" · ")||"No description supplied";
    const lines=pdf.splitTextToSize(desc,95);
    const h=Math.max(10,lines.length*3.5+4);
    if(y+h>276){nextPage();section("Transaction register · continued");drawTableHead();}
    setText(7,false,muted);pdf.text(String(r.transaction_date||"—"),colDate,y+3);
    setText(7,true,ink);pdf.text(lines,colDesc,y+3);
    setText(7,true,ink);pdf.text(String(r.amount)+" "+String(r.currency),colAmount,y+3);
    setText(6.5,true,statusColor(r.review_status));pdf.text(String(r.review_status||"unknown").replace("_"," ").toUpperCase(),colStatus,y+3,{align:"right"});
    y+=h;pdf.setDrawColor(line[0],line[1],line[2]);pdf.line(left,y,pageW-right,y);y+=2;
    if(r.document_id){ensure(2);setText(6,false,muted);pdf.text("Source document · "+String(r.document_id).slice(0,8),colDesc,y);y+=3;}
  }
  section("Imported email evidence","Messages are listed as references only. Billora does not infer or verify financial amounts from email snippets.");
  if(monthlyEmails.length===0)paragraph("No matching imported email messages were found for this period.",8);
  else for(const email of monthlyEmails){const date=email.message_date?new Date(email.message_date).toISOString().slice(0,10):"Date unavailable";const title=date+"  ·  "+(email.email_subject||"(no subject)");const detail=(email.sender||"Unknown sender")+"  ·  "+Number(email.attachment_count??0)+" attachment(s)  ·  "+String(email.import_status||"status unavailable");const h=wrapped(title,left,y,contentW,8,ink,true);y+=h+1;const h2=wrapped(detail,left+3,y,contentW-3,7,muted);y+=h2+3;ensure(2);}
  if(monthlyEmails.length===500)paragraph("The email evidence list is capped at 500 messages for this report.",7,muted);
  footer();
  const buffer=Buffer.from(pdf.output("arraybuffer"));const sha256=createHash("sha256").update(buffer).digest("hex");const id=crypto.randomUUID();const storagePath=workspace.id+"/"+id+".pdf";
  const {error:uploadError}=await admin.storage.from("billora-documents").upload(storagePath,buffer,{contentType:"application/pdf",upsert:false});if(uploadError)throw uploadError;
  const {data:document,error:documentError}=await admin.from("documents").insert({workspace_id:workspace.id,uploaded_by:user.id,kind:"other",original_filename:filename,storage_path:storagePath,mime_type:"application/pdf",size_bytes:buffer.length,sha256,document_date:start,vendor_name:"Billora",review_status:isDraft?"needs_review":"verified",source_type:"import",source_reference:"financial-report:"+start+":"+end+":"+version,extraction_data:{report_period_start:start,report_period_end:end,report_version:version,draft:isDraft,verified_transaction_count:scoped.length,pending_transaction_count:pending.length}}).select("id").single();
  if(documentError){await admin.storage.from("billora-documents").remove([storagePath]);throw documentError;}
  const {error:reportError}=await admin.from("monthly_reports").insert({workspace_id:workspace.id,created_by:user.id,period_start:start,period_end:end,currency:workspace.base_currency,report_version:version,pdf_document_id:document.id,methodology:{verified_only:true,excluded_internal_transfers:true,no_fx_conversion:true,draft:isDraft,totals_withheld_until_verified:isDraft},totals:{income:decimal(totals.income),expenses:decimal(totals.expenses),net_cash_flow:decimal(totals.income-totals.expenses)},report_data:{draft:isDraft,transaction_ids:scoped.map(r=>r.id),pending_transaction_ids:pending.map(r=>r.id),rejected_transaction_ids:rejected.map(r=>r.id),imported_email_ids:monthlyEmails.map(e=>e.id),email_evidence_count:monthlyEmails.length,email_evidence_display_capped:monthlyEmails.length===500,currency_breakdown:[...new Set(verified.map(r=>r.currency))],category_totals:Object.fromEntries([...categories].map(([k,v])=>[k,decimal(v)]))}});
  if(reportError){await admin.from("documents").delete().eq("id",document.id);await admin.storage.from("billora-documents").remove([storagePath]);throw reportError;}
  return NextResponse.json({ok:true,documentId:document.id,filename,version});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not generate PDF report."},{status:500});}
}
