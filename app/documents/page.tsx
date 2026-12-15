import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { DocumentVault, type VaultDocument } from "./document-vault";

export const dynamic="force-dynamic";
export default async function DocumentsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);
 if(!workspace)return <main className="min-h-screen bg-[#f6f8f5] p-8"><Link href="/dashboard" className="text-sm text-[#2f765b]">← Back to overview</Link><h1 className="mt-8 text-2xl font-semibold">No workspace found</h1></main>;
 const [{data:rows,error},{data:linked},{data:projects}]=await Promise.all([supabase.from("documents").select("id,original_filename,kind,mime_type,size_bytes,sha256,created_at,review_status,vendor_name,total_amount,currency,storage_path,document_date,extraction_status,extraction_error,extraction_data,project_id").eq("workspace_id",workspace.id).order("created_at",{ascending:false}),supabase.from("financial_transactions").select("document_id").eq("workspace_id",workspace.id).not("document_id","is",null),supabase.from("projects").select("id,name").eq("workspace_id",workspace.id).order("name")]);
 if(error)throw new Error("Unable to load your document vault.");
 return <DocumentVault workspaceId={workspace.id} userId={user.id} initialDocuments={(rows??[]) as VaultDocument[]} linkedDocumentIds={(linked??[]).map(r=>r.document_id as string)} projects={projects??[]} canEdit={workspace.role!=="viewer"} baseCurrency={workspace.base_currency}/>;
}
