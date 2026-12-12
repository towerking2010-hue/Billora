import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DocumentVault, type VaultDocument } from "./document-vault";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) {
    return <main className="min-h-screen bg-[#f6f8f5] p-8"><Link href="/" className="text-sm text-[#2f765b]">← Back to overview</Link><h1 className="mt-8 text-2xl font-semibold">No workspace found</h1><p className="mt-2 text-sm text-slate-500">Your account does not have a workspace yet. Contact support if this continues.</p></main>;
  }

  const { data: rows, error } = await supabase
    .from("documents")
    .select("id, original_filename, kind, mime_type, size_bytes, sha256, created_at, review_status, vendor_name, total_amount, currency, storage_path")
    .eq("workspace_id", membership.workspace_id)
    .order("created_at", { ascending: false });

  if (error) throw new Error("Unable to load your document vault.");

  return <DocumentVault workspaceId={membership.workspace_id} initialDocuments={(rows ?? []) as VaultDocument[]} />;
}
