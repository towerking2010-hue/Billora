import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { AssistantChat } from "./assistant-chat";

export const dynamic="force-dynamic";
export default async function AssistantPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)throw new Error("Workspace not found.");
 return <AssistantChat workspaceName={workspace.name} currency={workspace.base_currency}/>;
}
