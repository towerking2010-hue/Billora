import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { SettingsManager } from "./settings-manager";

export const dynamic="force-dynamic";
export default async function SettingsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:memberships}=await supabase.from("workspace_members").select("workspace_id,role").eq("user_id",user.id).order("joined_at",{ascending:true});
 const ids=(memberships??[]).map(m=>m.workspace_id);
 const [profile,workspaces]=await Promise.all([
  supabase.from("profiles").select("full_name,preferred_currency,timezone").eq("id",user.id).single(),
  ids.length?supabase.from("workspaces").select("id,name,kind,base_currency").in("id",ids):Promise.resolve({data:[],error:null})
 ]);
 if(profile.error||workspaces.error)throw new Error("Unable to load account settings.");
 const cookieStore=await cookies();const activeWorkspaceId=cookieStore.get("billora_workspace_id")?.value??ids[0]??"";
 return <SettingsManager activeWorkspaceId={activeWorkspaceId} userId={user.id} email={user.email??""} profile={profile.data} workspaces={workspaces.data??[]} roles={memberships??[]}/>;
}
