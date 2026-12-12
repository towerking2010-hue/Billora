import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime="nodejs";
export async function POST(request:Request) {
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const {data:member}=await supabase.from("workspace_members").select("workspace_id").eq("user_id",user.id).order("joined_at",{ascending:true}).limit(1).maybeSingle();if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const {data:connection}=await supabase.from("gmail_connections").select("id,email_address").eq("workspace_id",member.workspace_id).maybeSingle();if(!connection)return NextResponse.json({ok:true});
 const admin=createAdminClient();const {error}=await admin.from("gmail_connections").delete().eq("id",connection.id).eq("workspace_id",member.workspace_id);
 if(error)return NextResponse.json({error:"Could not disconnect Gmail."},{status:500});
 return NextResponse.json({ok:true});
}
