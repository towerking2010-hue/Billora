import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardView, type DashboardTransaction } from "./dashboard-view";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:membership}=await supabase.from("workspace_members").select("workspace_id").eq("user_id",user.id).order("joined_at",{ascending:true}).limit(1).maybeSingle();
 if(!membership)throw new Error("No workspace is associated with this account.");
 const [workspace,tx,docs,projects]=await Promise.all([
  supabase.from("workspaces").select("name,base_currency,kind").eq("id",membership.workspace_id).single(),
  supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,document_id").eq("workspace_id",membership.workspace_id).order("transaction_date",{ascending:false}).limit(100),
  supabase.from("documents").select("id,review_status").eq("workspace_id",membership.workspace_id),
  supabase.from("projects").select("id,status").eq("workspace_id",membership.workspace_id),
 ]);
 if(workspace.error||tx.error||docs.error||projects.error)throw new Error("Unable to load your dashboard.");
 return <DashboardView workspaceName={workspace.data.name} currency={workspace.data.base_currency} transactions={(tx.data??[]) as DashboardTransaction[]} documents={docs.data??[]} projects={projects.data??[]} emailConnected={false}/>;
}
