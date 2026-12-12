import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectsManager, type ProjectRow, type ProjectTransaction } from "./projects-manager";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const {data:{user}} = await supabase.auth.getUser();
  if(!user) redirect("/login");
  const {data:membership}=await supabase.from("workspace_members").select("workspace_id").eq("user_id",user.id).order("joined_at",{ascending:true}).limit(1).maybeSingle();
  if(!membership)return <main className="p-10">No workspace found. <Link href="/">Return home</Link></main>;
  const [projects,tx]=await Promise.all([
    supabase.from("projects").select("id,name,description,reference_code,status,budget_amount,currency,start_date,end_date,created_at").eq("workspace_id",membership.workspace_id).order("created_at",{ascending:false}),
    supabase.from("financial_transactions").select("project_id,kind,amount,currency,review_status,is_internal_transfer").eq("workspace_id",membership.workspace_id).not("project_id","is",null),
  ]);
  if(projects.error||tx.error)throw new Error("Unable to load project records.");
  return <ProjectsManager workspaceId={membership.workspace_id} userId={user.id} initialProjects={(projects.data??[]) as ProjectRow[]} transactions={(tx.data??[]) as ProjectTransaction[]}/>;
}
