import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { EmailConnections } from "./email-connections";

export const dynamic="force-dynamic";
export default async function EmailPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)throw new Error("Workspace not found.");
 const {data:connections,error}=await supabase.from("gmail_connections").select("id,email_address,status,connected_at,last_sync_at,last_error,scopes").eq("workspace_id",workspace.id);
 if(error)throw new Error("Unable to load email connection status.");
 return <EmailConnections connections={connections??[]}/>;
}
