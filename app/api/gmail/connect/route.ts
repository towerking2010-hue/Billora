import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";

export const runtime="nodejs";
export async function GET(request:Request) {
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.redirect(new URL("/login",request.url));
 const workspace=await getCurrentWorkspace(supabase,user.id);
 if(!workspace)return NextResponse.redirect(new URL("/email?error=no_workspace",request.url));
 if(!["owner","admin"].includes(workspace.role))return NextResponse.redirect(new URL("/email?error=admin_required",request.url));
 const clientId=process.env.GOOGLE_CLIENT_ID;const redirectUri=process.env.GOOGLE_REDIRECT_URI;
 if(!clientId||!redirectUri)return NextResponse.redirect(new URL("/email?error=google_not_configured",request.url));
 const state=randomBytes(32).toString("hex");
 const authUrl=new URL("https://accounts.google.com/o/oauth2/v2/auth");
 authUrl.searchParams.set("client_id",clientId);authUrl.searchParams.set("redirect_uri",redirectUri);
 authUrl.searchParams.set("response_type","code");authUrl.searchParams.set("scope","https://www.googleapis.com/auth/gmail.readonly");
 authUrl.searchParams.set("access_type","offline");authUrl.searchParams.set("prompt","consent");authUrl.searchParams.set("include_granted_scopes","true");authUrl.searchParams.set("state",state);
 const response=NextResponse.redirect(authUrl);
 response.cookies.set("billora_gmail_oauth_state",state,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:600});
 response.cookies.set("billora_gmail_workspace_id",workspace.id,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:600});
 return response;
}
