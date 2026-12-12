import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentWorkspace } from "@/lib/workspaces/current";

export const runtime="nodejs";
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)return NextResponse.json({error:"Workspace not found"},{status:404});
 const {data:membership}=await supabase.from("workspace_members").select("role").eq("workspace_id",workspace.id).eq("user_id",user.id).single();
 if(!membership||!["owner","admin"].includes(membership.role))return NextResponse.json({error:"Only workspace owners and admins can invite members."},{status:403});
 const body=await request.json().catch(()=>null);const email=typeof body?.email==="string"?body.email.trim().toLowerCase():"";const role=body?.role;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return NextResponse.json({error:"Enter a valid email address."},{status:400});
 if(role!=="member"&&role!=="viewer")return NextResponse.json({error:"Choose member or viewer access."},{status:400});
 const admin=createAdminClient();
 const {data:invitation,error:insertError}=await admin.from("workspace_invitations").insert({workspace_id:workspace.id,email,role,invited_by:user.id}).select("id").single();
 if(insertError)return NextResponse.json({error:insertError.code==="23505"?"There is already a pending invitation for this email.":insertError.message},{status:400});
 const appUrl=process.env.NEXT_PUBLIC_APP_URL??new URL(request.url).origin;
 const {error:inviteError}=await admin.auth.admin.inviteUserByEmail(email,{data:{billora_invitation_id:invitation.id},redirectTo:appUrl+"/auth/callback?next=/dashboard"});
 if(inviteError){await admin.from("workspace_invitations").delete().eq("id",invitation.id);return NextResponse.json({error:"Could not send the invitation. Configure Supabase Auth email delivery and check whether this address already has an account. "+inviteError.message},{status:400});}
 return NextResponse.json({ok:true,message:"Invitation email sent to "+email+"."});
}
