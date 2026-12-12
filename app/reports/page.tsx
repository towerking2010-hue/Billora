import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { ReportsDashboard,type ReportTransaction } from "./reports-dashboard";

export const dynamic="force-dynamic";
export default async function ReportsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)throw new Error("Workspace not found.");
 const [{data:tx,error},{data:reports,error:reportsError},{data:emails,error:emailsError}]=await Promise.all([supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,is_internal_transfer,document_id,project_id").eq("workspace_id",workspace.id).order("transaction_date",{ascending:false}).limit(5000),supabase.from("monthly_reports").select("id,period_start,period_end,currency,report_version,created_at,pdf_document_id").eq("workspace_id",workspace.id).order("created_at",{ascending:false}).limit(500),supabase.from("email_imports").select("id,gmail_message_id,email_subject,sender,snippet,message_date,attachment_count,import_status").eq("workspace_id",workspace.id).order("message_date",{ascending:false}).limit(5000)]);
 if(error||reportsError||emailsError)throw new Error("Unable to load report data.");
 const documentIds=(reports??[]).map(r=>r.pdf_document_id).filter((id):id is string=>Boolean(id));
 const {data:reportDocuments}=documentIds.length?await supabase.from("documents").select("id,original_filename,storage_path").in("id",documentIds):{data:[]};
 const savedReports=(reports??[]).map(r=>({...r,document:(reportDocuments??[]).find(d=>d.id===r.pdf_document_id)??null}));
 return <ReportsDashboard workspaceName={workspace.name} baseCurrency={workspace.base_currency} transactions={(tx??[]) as ReportTransaction[]} emailEvidence={emails??[]} savedReports={savedReports} canGenerate={workspace.role!=="viewer"}/>;
}
