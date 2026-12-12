import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptToken } from "@/lib/gmail/crypto";
import { getCurrentWorkspace } from "@/lib/workspaces/current";

export const runtime="nodejs";
export const maxDuration=60;
const allowed=new Set(["application/pdf","image/jpeg","image/png","image/webp","text/csv","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.ms-excel"]);
type Part={partId?:string;filename?:string;mimeType?:string;body?:{attachmentId?:string;size?:number;data?:string};parts?:Part[]};
function decodeBody(value:string){return Buffer.from(value.replace(/-/g,"+").replace(/_/g,"/"),"base64").toString("utf8");}
function extractEmailBody(part:Part):string{if(part.mimeType==="text/plain"&&part.body?.data)return decodeBody(part.body.data);for(const child of part.parts??[]){const found=extractEmailBody(child);if(found)return found;}if(part.mimeType==="text/html"&&part.body?.data)return decodeBody(part.body.data).replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<!--[\s\S]*?-->/g," ").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();return ""; }
function validAttachment(mime:string,b:Buffer):boolean{
 if(mime==="application/pdf")return b.subarray(0,5).toString()==="%PDF-";
 if(mime==="image/jpeg")return b[0]===0xff&&b[1]===0xd8&&b[2]===0xff;
 if(mime==="image/png")return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(mime==="image/webp")return b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP";
 if(mime==="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")return b[0]===0x50&&b[1]===0x4b;
 if(mime==="application/vnd.ms-excel")return b.subarray(0,8).equals(Buffer.from([0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]))||isUtf8Csv(b);
 if(mime==="text/csv")return isUtf8Csv(b);
 return false;
}
function isUtf8Csv(b:Buffer):boolean{try{new TextDecoder("utf-8",{fatal:true}).decode(b.subarray(0,Math.min(b.length,65536)));return !b.subarray(0,Math.min(b.length,4096)).includes(0);}catch{return false;}}
function flatten(parts:Part[]=[]):Part[]{return parts.flatMap(p=>[p,...flatten(p.parts??[])]);}
function header(headers:{name:string;value:string}[]|undefined,name:string){return headers?.find(h=>h.name.toLowerCase()===name.toLowerCase())?.value??"";}
function docKind(name:string):"receipt"|"invoice"|"bank_statement"|"bill"|"other"{const n=name.toLowerCase();if(n.includes("statement"))return "bank_statement";if(n.includes("invoice"))return "invoice";if(n.includes("receipt"))return "receipt";if(n.includes("bill"))return "bill";return "other";}
async function googleJson(url:string,token:string){const r=await fetch(url,{headers:{Authorization:"Bearer "+token}});const body=await r.json();if(!r.ok)throw new Error(body.error?.message??"Gmail API request failed.");return body;}

export async function POST(request:Request) {
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)return NextResponse.json({error:"Workspace not found"},{status:404});
 if(workspace.role==="viewer")return NextResponse.json({error:"Your workspace role is read-only. Ask an owner or admin to sync Gmail."},{status:403});
 const body=await request.json().catch(()=>({}));
 const historical=body?.historical===true;
 const startDate=typeof body?.startDate==="string"?body.startDate:null;
 const endDate=typeof body?.endDate==="string"?body.endDate:null;
 if((startDate&&!/^\d{4}-\d{2}-\d{2}$/.test(startDate))||(endDate&&!/^\d{4}-\d{2}-\d{2}$/.test(endDate))||(startDate&&endDate&&startDate>endDate))return NextResponse.json({error:"Choose a valid date range."},{status:400});
 const admin=createAdminClient();const {data:connection,error:connectionError}=await admin.from("gmail_connections").select("*").eq("workspace_id",workspace.id).maybeSingle();
 if(connectionError||!connection)return NextResponse.json({error:"Connect a Gmail account before syncing."},{status:400});
 try {
  const refreshToken=decryptToken(connection.refresh_token_ciphertext,connection.refresh_token_iv,connection.refresh_token_tag);
  const tokenResponse=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID??"",client_secret:process.env.GOOGLE_CLIENT_SECRET??"",refresh_token:refreshToken,grant_type:"refresh_token"})});
  const tokenData=await tokenResponse.json();if(!tokenResponse.ok||!tokenData.access_token)throw new Error("Gmail authorization expired. Disconnect and reconnect your Google account.");
  const accessToken=tokenData.access_token as string;
  const lastSyncDate=connection.last_sync_at?new Date(new Date(connection.last_sync_at).getTime()-24*60*60*1000).toISOString().slice(0,10).replace(/-/g,"/"):null;
  const terms='{bank statement "account statement" statement bank invoice receipt bill "payment received" "payment confirmation" "transaction alert" salary deposit withdrawal transfer "credit card" "debit card" "tax invoice" paid payment remittance "fund transfer" "account activity" Mashreq ADCB Aafaq "People\'s Bank" "Peoples Bank" "Bank of Ceylon" "Commercial Bank" "Sampath Bank" "Hatton National Bank" "Emirates NBD" "First Abu Dhabi Bank" "Dubai Islamic Bank" RAKBANK HSBC}';
  const continuing=historical?Boolean(connection.historical_sync_page_token&&connection.historical_sync_query):Boolean(connection.sync_page_token&&connection.sync_query);
  const gmailQuery=continuing?(historical?connection.historical_sync_query:connection.sync_query):historical?((startDate?"after:"+startDate.replace(/-/g,"/")+" ":"")+(endDate?"before:"+endDate.replace(/-/g,"/")+" ":"")+terms):(connection.sync_query||(lastSyncDate?"after:"+lastSyncDate+" "+terms:'newer_than:18m '+terms));
  const pageToken=continuing?(historical?connection.historical_sync_page_token:connection.sync_page_token):(!historical?connection.sync_page_token:null);
  const url=new URL("https://gmail.googleapis.com/gmail/v1/users/me/messages");url.searchParams.set("maxResults","25");url.searchParams.set("q",gmailQuery);if(pageToken)url.searchParams.set("pageToken",pageToken);
  const list=await googleJson(url.toString(),accessToken);
  const messages=(list.messages??[]) as {id:string;threadId:string}[];
  const nextPageToken=(list.nextPageToken??null) as string|null;
  const hasMore=Boolean(nextPageToken);
  let imported=0,attachmentsSaved=0,duplicates=0,unsupported=0,tooLarge=0,totalAttachmentBytes=0;
  const maxBatchBytes=100*1024*1024;
  for(const item of messages) {
   const msg=await googleJson("https://gmail.googleapis.com/gmail/v1/users/me/messages/"+encodeURIComponent(item.id)+"?format=full",accessToken);
   const headers=msg.payload?.headers as {name:string;value:string}[]|undefined;
   const subject=header(headers,"Subject");const sender=header(headers,"From");const dateText=header(headers,"Date");
   const messageDate=Number.isNaN(Date.parse(dateText))?null:new Date(dateText).toISOString();
   const payload=msg.payload as Part;
   const parts=flatten((payload?.parts??[]) as Part[]);
   const files=parts.filter(p=>p.filename&&p.body?.attachmentId);
   const bodyText=extractEmailBody(payload).slice(0,16000);
   const {error:emailError}=await admin.from("email_imports").upsert({workspace_id:workspace.id,connection_id:connection.id,gmail_message_id:item.id,email_subject:subject,sender,snippet:String(msg.snippet??"").slice(0,500),message_date:messageDate,attachment_count:files.length,body_text:bodyText,import_status:"needs_review"},{onConflict:"workspace_id,gmail_message_id"});
   if(emailError)throw emailError;
   imported++;
   if(bodyText.trim().length>80){
    const bodyBuffer=Buffer.from(bodyText,"utf8");const bodyHash=createHash("sha256").update(bodyBuffer).digest("hex");
    const {data:existingBody}=await admin.from("documents").select("id").eq("workspace_id",workspace.id).eq("sha256",bodyHash).maybeSingle();
    if(!existingBody){
     const bodyId=crypto.randomUUID();const bodyPath=workspace.id+"/"+bodyId+".txt";
     const {error:bodyUploadError}=await admin.storage.from("billora-documents").upload(bodyPath,bodyBuffer,{contentType:"text/plain",upsert:false});
     if(bodyUploadError)throw bodyUploadError;
     const bodyName=(subject||"Financial email").replace(/[\\/:*?"<>|]/g," ").slice(0,160)+" - email.txt";
     const {error:bodyDocError}=await admin.from("documents").insert({workspace_id:workspace.id,uploaded_by:user.id,kind:"other",original_filename:bodyName.slice(0,255),storage_path:bodyPath,mime_type:"text/plain",size_bytes:bodyBuffer.length,sha256:bodyHash,document_date:messageDate?.slice(0,10)??null,vendor_name:sender.slice(0,180)||null,review_status:"needs_review",source_type:"gmail",source_reference:item.id+":body",extraction_data:{gmail_message_id:item.id,email_subject:subject}});
     if(bodyDocError){await admin.storage.from("billora-documents").remove([bodyPath]);if(bodyDocError.code==="23505")duplicates++;else throw bodyDocError;}else attachmentsSaved++;
    }else duplicates++;
   }
   for(const part of files) {
    const mime=String(part.mimeType??"").toLowerCase();if(!allowed.has(mime)){unsupported++;continue;}
    const size=Number(part.body?.size??0);if(size>25*1024*1024){tooLarge++;continue;}
    const attachment=await googleJson("https://gmail.googleapis.com/gmail/v1/users/me/messages/"+encodeURIComponent(item.id)+"/attachments/"+encodeURIComponent(part.body!.attachmentId!),accessToken);
    const raw=String(attachment.data??"");const buffer=Buffer.from(raw.replace(/-/g,"+").replace(/_/g,"/"),"base64");
    if(buffer.length===0||buffer.length>25*1024*1024||totalAttachmentBytes+buffer.length>maxBatchBytes){tooLarge++;continue;}
    if(!validAttachment(mime,buffer)){unsupported++;continue;}
    totalAttachmentBytes+=buffer.length;
    const sha256=createHash("sha256").update(buffer).digest("hex");
    const {data:existing}=await admin.from("documents").select("id").eq("workspace_id",workspace.id).eq("sha256",sha256).maybeSingle();
    if(existing){duplicates++;continue;}
    const sourceReference=item.id+":"+(part.body?.attachmentId??part.partId??part.filename);
    const {data:existingSource}=await admin.from("documents").select("id").eq("workspace_id",workspace.id).eq("source_reference",sourceReference).maybeSingle();
    if(existingSource){duplicates++;continue;}
    const ext=(part.filename??"file").split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,8)||"file";
    const path=workspace.id+"/"+crypto.randomUUID()+"."+ext;
    const {error:storageError}=await admin.storage.from("billora-documents").upload(path,buffer,{contentType:mime,upsert:false});
    if(storageError)throw storageError;
    const {error:docError}=await admin.from("documents").insert({workspace_id:workspace.id,uploaded_by:user.id,kind:docKind(part.filename??""),original_filename:part.filename??"email-attachment",storage_path:path,mime_type:mime,size_bytes:buffer.length,sha256,document_date:messageDate?.slice(0,10)??null,vendor_name:sender.slice(0,180)||null,review_status:"needs_review",source_type:"gmail",source_reference:sourceReference,extraction_data:{gmail_message_id:item.id,email_subject:subject}});
    if(docError){await admin.storage.from("billora-documents").remove([path]);if(docError.code==="23505"){duplicates++;continue;}throw docError;}
    attachmentsSaved++;
   }
  }
  const {error:cursorError}=await admin.from("gmail_connections").update(historical?{historical_sync_page_token:nextPageToken,historical_sync_query:hasMore?gmailQuery:null,last_sync_at:hasMore?connection.last_sync_at:new Date().toISOString(),last_error:null,status:"connected"}:{sync_page_token:nextPageToken,sync_query:hasMore?gmailQuery:null,last_sync_at:hasMore?connection.last_sync_at:new Date().toISOString(),last_error:null,status:"connected"}).eq("id",connection.id);
  if(cursorError)throw new Error("Emails were imported, but Billora could not save the Gmail sync cursor. Retry the batch; duplicate detection will protect already imported files.");
  return NextResponse.json({ok:true,emailsImported:imported,attachmentsSaved,duplicates,unsupported,tooLarge,hasMore});
 } catch(error) {
  const message=error instanceof Error?error.message:"Gmail sync failed.";
  await admin.from("gmail_connections").update({last_error:message.slice(0,300),status:message.toLowerCase().includes("authorization")?"needs_reauth":"error"}).eq("id",connection.id);
  return NextResponse.json({error:message},{status:500});
 }
}
