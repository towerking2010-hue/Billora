import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EmailConnections } from "./email-connections";

export const dynamic="force-dynamic";
export default async function EmailPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:member}=await supabase.from("workspace_members").select("workspace_id").eq("user_id",user.id).order("joined_at",{ascending:true}).limit(1).maybeSingle();
 if(!member)throw new Error("Workspace not found.");
 const {data:connections,error}=await supabase.from("gmail_connections").select("id,email_address,status,connected_at,last_sync_at,last_error,scopes").eq("workspace_id",member.workspace_id);
 if(error)throw new Error("Unable to load email connection status.");
 return <EmailConnections connections={connections??[]}/>;
}
