import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { ProjectsManager,type ProjectRow,type ProjectTransaction } from "./projects-manager";

export const dynamic="force-dynamic";
export default async function ProjectsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)throw new Error("Workspace not found.");
 const [projects,tx]=await Promise.all([
  supabase.from("projects").select("id,name,description,reference_code,status,budget_amount,currency,start_date,end_date,created_at").eq("workspace_id",workspace.id).order("created_at",{ascending:false}),
  supabase.from("financial_transactions").select("project_id,kind,amount,currency,review_status,is_internal_transfer").eq("workspace_id",workspace.id).not("project_id","is",null)
 ]);
 if(projects.error||tx.error)throw new Error("Unable to load project records.");
 return <ProjectsManager workspaceId={workspace.id} userId={user.id} initialProjects={(projects.data??[]) as ProjectRow[]} transactions={(tx.data??[]) as ProjectTransaction[]} canEdit={workspace.role!=="viewer"} canDelete={["owner","admin"].includes(workspace.role)}/>;
}
