import { NextRequest,NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptToken } from "@/lib/gmail/crypto";

export const runtime="nodejs";
export async function GET(request:NextRequest) {
 const origin=request.nextUrl.origin;const state=request.nextUrl.searchParams.get("state");const saved=request.cookies.get("billora_gmail_oauth_state")?.value;
 const response=(path:string)=>{const r=NextResponse.redirect(new URL(path,origin));r.cookies.delete("billora_gmail_oauth_state");r.cookies.delete("billora_gmail_workspace_id");return r;};
 if(!state||!saved||state!==saved)return response("/email?error=oauth_state");
 if(request.nextUrl.searchParams.get("error"))return response("/email?error=oauth_denied");
 const code=request.nextUrl.searchParams.get("code");if(!code)return response("/email?error=oauth_code");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return response("/login");
 const workspaceId=request.cookies.get("billora_gmail_workspace_id")?.value;
 if(!workspaceId)return response("/email?error=no_workspace");
 const {data:membership}=await supabase.from("workspace_members").select("workspace_id,role").eq("workspace_id",workspaceId).eq("user_id",user.id).maybeSingle();
 if(!membership||!["owner","admin"].includes(membership.role))return response("/email?error=admin_required");
 const clientId=process.env.GOOGLE_CLIENT_ID;const clientSecret=process.env.GOOGLE_CLIENT_SECRET;const redirectUri=process.env.GOOGLE_REDIRECT_URI;
 if(!clientId||!clientSecret||!redirectUri)return response("/email?error=google_not_configured");
 try {
  const tokenResponse=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code,client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,grant_type:"authorization_code"})});
  const tokens=await tokenResponse.json();if(!tokenResponse.ok||!tokens.refresh_token)throw new Error("Google did not return a refresh token. Revoke Billora's access in Google Account settings and reconnect with consent.");
  const profileResponse=await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile",{headers:{Authorization:"Bearer "+tokens.access_token}});
  const profile=await profileResponse.json();if(!profileResponse.ok||!profile.emailAddress)throw new Error("Could not read the connected Gmail address.");
  const encrypted=encryptToken(tokens.refresh_token);const admin=createAdminClient();
  const {error}=await admin.from("gmail_connections").upsert({workspace_id:workspaceId,connected_by:user.id,email_address:profile.emailAddress,refresh_token_ciphertext:encrypted.ciphertext,refresh_token_iv:encrypted.iv,refresh_token_tag:encrypted.tag,scopes:String(tokens.scope??"").split(" "),status:"connected",last_error:null},{onConflict:"workspace_id"});
  if(error)throw error;
  return response("/email?connected=1");
 } catch(error) {
  const detail=error instanceof Error?error.message:"OAuth connection failed.";
  return response("/email?error="+encodeURIComponent(detail.slice(0,180)));
 }
}
