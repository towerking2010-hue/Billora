import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { DashboardView, type DashboardTransaction } from "./dashboard-view";

export const dynamic="force-dynamic";
export default async function DashboardPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)throw new Error("No workspace is associated with this account.");
 const now=new Date();const monthStart=new Date(now.getFullYear(),now.getMonth(),1).toISOString().slice(0,10);const today=now.toISOString().slice(0,10);
 const [tx,monthTx,docs,projects,email,pending]=await Promise.all([
  supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,document_id,is_internal_transfer").eq("workspace_id",workspace.id).order("transaction_date",{ascending:false}).limit(10),
  supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,document_id,is_internal_transfer").eq("workspace_id",workspace.id).gte("transaction_date",monthStart).lte("transaction_date",today).order("transaction_date",{ascending:false}).limit(5000),
  supabase.from("documents").select("id,review_status").eq("workspace_id",workspace.id),
  supabase.from("projects").select("id,status").eq("workspace_id",workspace.id),
  supabase.from("gmail_connections").select("id,status").eq("workspace_id",workspace.id).maybeSingle(),
  supabase.from("financial_transactions").select("id",{count:"exact",head:true}).eq("workspace_id",workspace.id).eq("review_status","needs_review")
 ]);
 if(tx.error||monthTx.error||docs.error||projects.error||email.error||pending.error)throw new Error("Unable to load your dashboard.");
 return <DashboardView workspaceName={workspace.name} currency={workspace.base_currency} transactions={(tx.data??[]) as DashboardTransaction[]} monthTransactions={(monthTx.data??[]) as DashboardTransaction[]} pendingCount={pending.count??0} documents={docs.data??[]} projects={projects.data??[]} emailConnected={Boolean(email.data)}/>;
}
