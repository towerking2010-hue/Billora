import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentWorkspace } from "@/lib/workspaces/current";

export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)return NextResponse.json({error:"Workspace not found"},{status:404});
 const {data:membership}=await supabase.from("workspace_members").select("role").eq("workspace_id",workspace.id).eq("user_id",user.id).single();
 if(!membership||!["owner","admin"].includes(membership.role))return NextResponse.json({error:"Only workspace owners and admins can revoke invitations."},{status:403});
 const body=await request.json().catch(()=>null);if(typeof body?.invitationId!=="string")return NextResponse.json({error:"Invalid invitation."},{status:400});
 const admin=createAdminClient();const {error}=await admin.from("workspace_invitations").update({status:"revoked"}).eq("id",body.invitationId).eq("workspace_id",workspace.id).eq("status","pending");
 if(error)return NextResponse.json({error:"Could not revoke invitation."},{status:500});
 return NextResponse.json({ok:true});
}
