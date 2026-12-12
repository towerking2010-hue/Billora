import { NextResponse } from "next/server";
import { createHash,randomUUID } from "node:crypto";
import { jsPDF } from "jspdf";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentWorkspace } from "@/lib/workspaces/current";

export const runtime="nodejs";
const SCALE=10000n;
function units(v:number|string){const [w,f=""]=String(v).split(".");return BigInt(w||"0")*SCALE+BigInt((f+"0000").slice(0,4));}
function decimal(v:bigint){const n=v<0n?-v:v;return (v<0n?"-":"")+(n/SCALE).toString()+"."+(n%SCALE).toString().padStart(4,"0");}
export async function POST(request:Request,context:{params:Promise<{id:string}>}){
 const {id}=await context.params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)return NextResponse.json({error:"Workspace not found"},{status:404});
 if(workspace.role==="viewer")return NextResponse.json({error:"Your workspace role is read-only. Ask an owner or admin to create project reports."},{status:403});
 const {data:project,error:projectError}=await supabase.from("projects").select("id,name,description,reference_code,status,budget_amount,currency,start_date,end_date").eq("id",id).eq("workspace_id",workspace.id).single();
 if(projectError||!project)return NextResponse.json({error:"Project not found."},{status:404});
 const {data:rows,error}=await supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,is_internal_transfer,document_id").eq("workspace_id",workspace.id).eq("project_id",id).order("transaction_date",{ascending:true}).limit(5000);
 if(error)return NextResponse.json({error:"Could not load project transactions."},{status:500});
 const records=rows??[];const verified=records.filter(r=>r.review_status==="verified"&&r.currency===project.currency&&!r.is_internal_transfer&&r.kind!=="transfer");
 const pending=records.filter(r=>r.review_status==="needs_review");const rejected=records.filter(r=>r.review_status==="rejected");
 const totals=verified.reduce((a,r)=>{const v=units(r.amount);if(r.kind==="income")a.income+=v;if(r.kind==="expense"||r.kind==="fee")a.costs+=v;if(r.kind==="refund")a.costs-=v;return a;},{income:0n,costs:0n});
 const budget=project.budget_amount===null?null:units(project.budget_amount);
 const budgetRemaining=budget===null?null:budget-totals.costs;
 const admin=createAdminClient();const {data:previous,error:prevError}=await admin.from("project_reports").select("report_version").eq("workspace_id",workspace.id).eq("project_id",id).order("report_version",{ascending:false}).limit(1);
 if(prevError)return NextResponse.json({error:"Could not determine report version."},{status:500});
 const version=(previous?.[0]?.report_version??0)+1;const filename=`Billora Project Close - ${project.name} v${version}.pdf`;
 try{
  const pdf=new jsPDF({unit:"mm",format:"a4"});let y=20;const left=18;const width=174;
  const add=(value:string,size=10,bold=false,color=[42,62,49])=>{pdf.setFont("helvetica",bold?"bold":"normal");pdf.setFontSize(size);pdf.setTextColor(color[0],color[1],color[2]);const lines=pdf.splitTextToSize(value,width);if(y+lines.length*(size*.45)>278){pdf.addPage();y=20;}pdf.text(lines,left,y);y+=lines.length*(size*.45)+3;};
  add("billora",22,true,[40,91,67]);add("Project close report",16,true);add(project.name,12,true);add(`Reference: ${project.reference_code??"—"} | Status: ${project.status} | Currency: ${project.currency}`,9,false,[105,120,109]);add(`Project period: ${project.start_date??"Not set"} to ${project.end_date??"Not set"}`,9);add(`Budget: ${project.budget_amount??"Not set"} ${project.currency}`,10,true);if(budgetRemaining!==null)add("Budget remaining: "+decimal(budgetRemaining)+" "+project.currency,9);y+=3;
  add("FINANCIAL SUMMARY",10,true,[47,118,91]);add("Verified income: "+decimal(totals.income)+" "+project.currency,11,true);add("Verified costs (net of refunds): "+decimal(totals.costs)+" "+project.currency,11,true);add("Project result: "+decimal(totals.income-totals.costs)+" "+project.currency,13,true,[40,91,67]);
  add(`Transactions: ${records.length} | Verified and included: ${verified.length} | Needs review: ${pending.length} | Rejected: ${rejected.length}`,9);add("Only verified records in the project's currency are included. Other currencies and unreviewed records are excluded. Transfers are excluded. Outstanding receivables/payables are not inferred from this ledger.",8,false,[105,120,109]);y+=4;
  add("TRANSACTION DETAIL",10,true,[47,118,91]);for(const r of records)add(`${r.transaction_date} | ${r.description} | ${r.kind} | ${r.amount} ${r.currency} | ${r.review_status}`,8,false,[65,80,70]);
  add("Evidence linked: "+verified.filter(r=>r.document_id).length+" of "+verified.length+" included records.",8,false,[105,120,109]);
  const buffer=Buffer.from(pdf.output("arraybuffer"));const sha256=createHash("sha256").update(buffer).digest("hex");const docId=randomUUID();const storagePath=workspace.id+"/"+docId+".pdf";
  const {error:uploadError}=await admin.storage.from("billora-documents").upload(storagePath,buffer,{contentType:"application/pdf",upsert:false});if(uploadError)throw uploadError;
  const {data:doc,error:docError}=await admin.from("documents").insert({workspace_id:workspace.id,uploaded_by:user.id,kind:"other",original_filename:filename.slice(0,255),storage_path:storagePath,mime_type:"application/pdf",size_bytes:buffer.length,sha256,document_date:project.end_date??null,vendor_name:"Billora",review_status:"verified",source_type:"import",source_reference:"project-report:"+id+":"+version,extraction_data:{project_id:id,report_version:version}}).select("id").single();
  if(docError){await admin.storage.from("billora-documents").remove([storagePath]);throw docError;}
  const {error:saveError}=await admin.from("project_reports").insert({workspace_id:workspace.id,project_id:id,created_by:user.id,report_version:version,pdf_document_id:doc.id,currency:project.currency,totals:{income:decimal(totals.income),costs:decimal(totals.costs),result:decimal(totals.income-totals.costs)},report_data:{verified_transaction_ids:verified.map(r=>r.id),pending_transaction_ids:pending.map(r=>r.id),rejected_transaction_ids:rejected.map(r=>r.id)}});
  if(saveError){await admin.from("documents").delete().eq("id",doc.id);await admin.storage.from("billora-documents").remove([storagePath]);throw saveError;}
  return NextResponse.json({ok:true,filename,version,documentId:doc.id});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not generate project report."},{status:500});}
}
