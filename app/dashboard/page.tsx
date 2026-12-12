import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { DashboardView, type DashboardTransaction } from "./dashboard-view";

export const dynamic="force-dynamic";
export default async function DashboardPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)throw new Error("No workspace is associated with this account.");
 const [tx,docs,projects,email]=await Promise.all([
  supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,document_id").eq("workspace_id",workspace.id).order("transaction_date",{ascending:false}).limit(100),
  supabase.from("documents").select("id,review_status").eq("workspace_id",workspace.id),
  supabase.from("projects").select("id,status").eq("workspace_id",workspace.id),
  supabase.from("gmail_connections").select("id,status").eq("workspace_id",workspace.id).maybeSingle()
 ]);
 if(tx.error||docs.error||projects.error||email.error)throw new Error("Unable to load your dashboard.");
 return <DashboardView workspaceName={workspace.name} currency={workspace.base_currency} transactions={(tx.data??[]) as DashboardTransaction[]} documents={docs.data??[]} projects={projects.data??[]} emailConnected={Boolean(email.data)}/>;
}
