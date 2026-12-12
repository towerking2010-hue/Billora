import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptToken } from "@/lib/gmail/crypto";

export const runtime="nodejs";
const allowed=new Set(["application/pdf","image/jpeg","image/png","image/webp","text/csv","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.ms-excel"]);
type Part={partId?:string;filename?:string;mimeType?:string;body?:{attachmentId?:string;size?:number};parts?:Part[]};
function flatten(parts:Part[]=[]):Part[]{return parts.flatMap(p=>[p,...flatten(p.parts??[])]);}
function header(headers:{name:string;value:string}[]|undefined,name:string){return headers?.find(h=>h.name.toLowerCase()===name.toLowerCase())?.value??"";}
function docKind(name:string):"receipt"|"invoice"|"bank_statement"|"bill"|"other"{const n=name.toLowerCase();if(n.includes("statement"))return "bank_statement";if(n.includes("invoice"))return "invoice";if(n.includes("receipt"))return "receipt";if(n.includes("bill"))return "bill";return "other";}
async function googleJson(url:string,token:string){const r=await fetch(url,{headers:{Authorization:"Bearer "+token}});const body=await r.json();if(!r.ok)throw new Error(body.error?.message??"Gmail API request failed.");return body;}

export async function POST() {
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const {data:member}=await supabase.from("workspace_members").select("workspace_id").eq("user_id",user.id).order("joined_at",{ascending:true}).limit(1).maybeSingle();if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const admin=createAdminClient();const {data:connection,error:connectionError}=await admin.from("gmail_connections").select("*").eq("workspace_id",member.workspace_id).maybeSingle();
 if(connectionError||!connection)return NextResponse.json({error:"Connect a Gmail account before syncing."},{status:400});
 try {
  const refreshToken=decryptToken(connection.refresh_token_ciphertext,connection.refresh_token_iv,connection.refresh_token_tag);
  const tokenResponse=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID??"",client_secret:process.env.GOOGLE_CLIENT_SECRET??"",refresh_token:refreshToken,grant_type:"refresh_token"})});
  const tokenData=await tokenResponse.json();if(!tokenResponse.ok||!tokenData.access_token)throw new Error("Gmail authorization expired. Disconnect and reconnect your Google account.");
  const accessToken=tokenData.access_token as string;
  const list=await googleJson("https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=40&q="+encodeURIComponent('newer_than:18m {receipt invoice statement bill "payment received" "order confirmation"}'),accessToken);
  const messages=(list.messages??[]) as {id:string;threadId:string}[];let imported=0,attachmentsSaved=0,duplicates=0,unsupported=0,tooLarge=0;
  for(const item of messages) {
   const msg=await googleJson("https://gmail.googleapis.com/gmail/v1/users/me/messages/"+encodeURIComponent(item.id)+"?format=full",accessToken);
   const headers=msg.payload?.headers as {name:string;value:string}[]|undefined;
   const subject=header(headers,"Subject");const sender=header(headers,"From");const dateText=header(headers,"Date");
   const messageDate=Number.isNaN(Date.parse(dateText))?null:new Date(dateText).toISOString();
   const parts=flatten((msg.payload?.parts??[]) as Part[]);
   const files=parts.filter(p=>p.filename&&p.body?.attachmentId);
   const {error:emailError}=await admin.from("email_imports").upsert({workspace_id:member.workspace_id,connection_id:connection.id,gmail_message_id:item.id,email_subject:subject,sender,snippet:String(msg.snippet??"").slice(0,500),message_date:messageDate,attachment_count:files.length,import_status:"needs_review"},{onConflict:"workspace_id,gmail_message_id"});
   if(emailError)throw emailError;
   imported++;
   for(const part of files) {
    const mime=String(part.mimeType??"").toLowerCase();if(!allowed.has(mime)){unsupported++;continue;}
    const size=Number(part.body?.size??0);if(size>25*1024*1024){tooLarge++;continue;}
    const attachment=await googleJson("https://gmail.googleapis.com/gmail/v1/users/me/messages/"+encodeURIComponent(item.id)+"/attachments/"+encodeURIComponent(part.body!.attachmentId!),accessToken);
    const raw=String(attachment.data??"");const buffer=Buffer.from(raw.replace(/-/g,"+").replace(/_/g,"/"),"base64");
    if(buffer.length===0||buffer.length>25*1024*1024){tooLarge++;continue;}
    const sha256=createHash("sha256").update(buffer).digest("hex");
    const {data:existing}=await admin.from("documents").select("id").eq("workspace_id",member.workspace_id).eq("sha256",sha256).maybeSingle();
    if(existing){duplicates++;continue;}
    const sourceReference=item.id+":"+(part.body?.attachmentId??part.partId??part.filename);
    const {data:existingSource}=await admin.from("documents").select("id").eq("workspace_id",member.workspace_id).eq("source_reference",sourceReference).maybeSingle();
    if(existingSource){duplicates++;continue;}
    const ext=(part.filename??"file").split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,8)||"file";
    const path=member.workspace_id+"/"+crypto.randomUUID()+"."+ext;
    const {error:storageError}=await admin.storage.from("billora-documents").upload(path,buffer,{contentType:mime,upsert:false});
    if(storageError)throw storageError;
    const {error:docError}=await admin.from("documents").insert({workspace_id:member.workspace_id,uploaded_by:user.id,kind:docKind(part.filename??""),original_filename:part.filename??"email-attachment",storage_path:path,mime_type:mime,size_bytes:buffer.length,sha256,document_date:messageDate?.slice(0,10)??null,vendor_name:sender.slice(0,180)||null,review_status:"needs_review",source_type:"gmail",source_reference:sourceReference,extraction_data:{gmail_message_id:item.id,email_subject:subject}});
    if(docError){await admin.storage.from("billora-documents").remove([path]);if(docError.code==="23505"){duplicates++;continue;}throw docError;}
    attachmentsSaved++;
   }
  }
  await admin.from("gmail_connections").update({last_sync_at:new Date().toISOString(),last_error:null,status:"connected"}).eq("id",connection.id);
  return NextResponse.json({ok:true,emailsImported:imported,attachmentsSaved,duplicates,unsupported,tooLarge});
 } catch(error) {
  const message=error instanceof Error?error.message:"Gmail sync failed.";
  await admin.from("gmail_connections").update({last_error:message.slice(0,300),status:message.toLowerCase().includes("authorization")?"needs_reauth":"error"}).eq("id",connection.id);
  return NextResponse.json({error:message},{status:500});
 }
}
