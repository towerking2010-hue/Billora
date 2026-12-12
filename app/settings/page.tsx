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
 const cookieStore=await cookies();const preferred=cookieStore.get("billora_workspace_id")?.value;const activeWorkspaceId=preferred&&ids.includes(preferred)?preferred:ids[0]??"";
 const activeRole=memberships?.find(m=>m.workspace_id===activeWorkspaceId)?.role??"viewer";
 const {data:members}=activeWorkspaceId?await supabase.from("workspace_members").select("user_id,role,joined_at").eq("workspace_id",activeWorkspaceId).order("joined_at",{ascending:true}):{data:[]};
 const memberIds=(members??[]).map(m=>m.user_id);
 const {data:memberProfiles}=memberIds.length?await supabase.from("profiles").select("id,full_name").in("id",memberIds):{data:[]};
 const team=(members??[]).map(m=>({...m,full_name:memberProfiles?.find(p=>p.id===m.user_id)?.full_name??null}));
 const {data:invitations}=["owner","admin"].includes(activeRole)?await supabase.from("workspace_invitations").select("id,email,role,status,expires_at,created_at").eq("workspace_id",activeWorkspaceId).order("created_at",{ascending:false}).limit(50):{data:[]};
 return <SettingsManager activeWorkspaceId={activeWorkspaceId} userId={user.id} email={user.email??""} profile={profile.data} workspaces={workspaces.data??[]} roles={memberships??[]} team={team} invitations={invitations??[]} canManageTeam={["owner","admin"].includes(activeRole)}/>;
}
