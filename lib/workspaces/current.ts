import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export type WorkspaceRole="owner"|"admin"|"member"|"viewer";
export type WorkspaceRecord={id:string;name:string;kind:"personal"|"business";base_currency:string;role:WorkspaceRole};

export async function getCurrentWorkspace(supabase:SupabaseClient,userId:string):Promise<WorkspaceRecord|null>{
 const {data:memberships,error}=await supabase.from("workspace_members").select("workspace_id,role").eq("user_id",userId).order("joined_at",{ascending:true});
 if(error||!memberships?.length)return null;
 const ids=memberships.map(m=>m.workspace_id);
 const cookieStore=await cookies();
 const preferred=cookieStore.get("billora_workspace_id")?.value;
 const selected=preferred&&ids.includes(preferred)?preferred:ids[0];
 const membership=memberships.find(m=>m.workspace_id===selected);
 if(!membership)return null;
 const {data}=await supabase.from("workspaces").select("id,name,kind,base_currency").eq("id",selected).maybeSingle();
 return data?({...data,role:membership.role as WorkspaceRole} as WorkspaceRecord):null;
}
