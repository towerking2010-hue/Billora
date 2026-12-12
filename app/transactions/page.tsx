import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { TransactionsManager,type TransactionRow,type ProjectOption } from "./transactions-manager";

export const dynamic="force-dynamic";
export default async function TransactionsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)throw new Error("Workspace not found.");
 const [tx,projects,documents]=await Promise.all([
  supabase.from("financial_transactions").select("id,kind,transaction_date,description,counterparty,amount,currency,category,project_id,review_status,document_id,source_data").eq("workspace_id",workspace.id).order("transaction_date",{ascending:false}).limit(500),
  supabase.from("projects").select("id,name,currency").eq("workspace_id",workspace.id).order("name"),
  supabase.from("documents").select("id,original_filename,storage_path").eq("workspace_id",workspace.id).order("created_at",{ascending:false}).limit(300)
 ]);
 if(tx.error||projects.error||documents.error)throw new Error("Unable to load workspace finance records.");
 return <TransactionsManager workspaceId={workspace.id} initialTransactions={(tx.data??[]) as TransactionRow[]} projects={(projects.data??[]) as ProjectOption[]} documents={(documents.data??[]) as {id:string;original_filename:string;storage_path:string}[]} userId={user.id} canEdit={workspace.role!=="viewer"} canDelete={["owner","admin"].includes(workspace.role)}/>;
}
