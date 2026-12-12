import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TransactionsManager, type TransactionRow, type ProjectOption } from "./transactions-manager";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase.from("workspace_members")
    .select("workspace_id").eq("user_id", user.id)
    .order("joined_at", { ascending: true }).limit(1).maybeSingle();

  if (!membership) return <main className="p-10">No workspace found. <Link href="/">Return home</Link></main>;

  const [transactions, projects] = await Promise.all([
    supabase.from("financial_transactions")
      .select("id, kind, transaction_date, description, counterparty, amount, currency, category, project_id, review_status, document_id")
      .eq("workspace_id", membership.workspace_id)
      .order("transaction_date", { ascending: false }).limit(500),
    supabase.from("projects").select("id, name, currency").eq("workspace_id", membership.workspace_id).order("name"),
  ]);
  if (transactions.error || projects.error) throw new Error("Unable to load workspace finance records.");

  return <TransactionsManager workspaceId={membership.workspace_id}
    initialTransactions={(transactions.data ?? []) as TransactionRow[]}
    projects={(projects.data ?? []) as ProjectOption[]} userId={user.id} />;
}
