import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const body=await request.json().catch(()=>null);const workspaceId=body?.workspaceId;
 if(typeof workspaceId!=="string")return NextResponse.json({error:"Invalid workspace."},{status:400});
 const {data:member}=await supabase.from("workspace_members").select("workspace_id").eq("workspace_id",workspaceId).eq("user_id",user.id).maybeSingle();
 if(!member)return NextResponse.json({error:"You do not have access to that workspace."},{status:403});
 const response=NextResponse.json({ok:true});response.cookies.set("billora_workspace_id",workspaceId,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*24*365});return response;
}
