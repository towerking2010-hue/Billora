import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ReportsDashboard, type ReportTransaction } from "./reports-dashboard";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:membership}=await supabase.from("workspace_members").select("workspace_id").eq("user_id",user.id).order("joined_at",{ascending:true}).limit(1).maybeSingle();
 if(!membership)return <main className="p-10">No workspace found. <Link href="/">Return home</Link></main>;
 const [tx,workspace]=await Promise.all([
  supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,review_status,is_internal_transfer,document_id,project_id").eq("workspace_id",membership.workspace_id).order("transaction_date",{ascending:false}).limit(5000),
  supabase.from("workspaces").select("name,base_currency").eq("id",membership.workspace_id).single()
 ]);
 if(tx.error||workspace.error)throw new Error("Unable to load report data.");
 return <ReportsDashboard workspaceId={membership.workspace_id} userId={user.id} workspaceName={workspace.data.name} baseCurrency={workspace.data.base_currency} transactions={(tx.data??[]) as ReportTransaction[]}/>;
}
