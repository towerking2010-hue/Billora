import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { ReportsDashboard,type ReportTransaction } from "./reports-dashboard";

export const dynamic="force-dynamic";
export default async function ReportsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)throw new Error("Workspace not found.");
 const {data:tx,error}=await supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,is_internal_transfer,document_id,project_id").eq("workspace_id",workspace.id).order("transaction_date",{ascending:false}).limit(5000);
 if(error)throw new Error("Unable to load report data.");
 return <ReportsDashboard workspaceId={workspace.id} userId={user.id} workspaceName={workspace.name} baseCurrency={workspace.base_currency} transactions={(tx??[]) as ReportTransaction[]}/>;
}
