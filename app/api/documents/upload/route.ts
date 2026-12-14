import { NextResponse } from "next/server";
import { createHash,randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime="nodejs";
const types:Record<string,string>={pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",csv:"text/csv",txt:"text/plain",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",xls:"application/vnd.ms-excel"};
function validContent(ext:string,b:Buffer){
 if(ext==="pdf")return b.subarray(0,5).toString()==="%PDF-";
 if(ext==="jpg"||ext==="jpeg")return b[0]===0xff&&b[1]===0xd8&&b[2]===0xff;
 if(ext==="png")return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(ext==="webp")return b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP";
 if(ext==="xls")return b.subarray(0,8).equals(Buffer.from([0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]));
 if(ext==="xlsx")return b[0]===0x50&&b[1]===0x4b;
 if(ext==="txt"){try{new TextDecoder("utf-8",{fatal:true}).decode(b);return !b.includes(0);}catch{return false;}}
 if(ext==="csv"){try{new TextDecoder("utf-8",{fatal:true}).decode(b.subarray(0,Math.min(b.length,65536)));return !b.subarray(0,Math.min(b.length,4096)).includes(0);}catch{return false;}}
 return false;
}
function kind(name:string):"receipt"|"invoice"|"bank_statement"|"bill"|"contract"|"other"{const n=name.toLowerCase();if(n.includes("statement"))return"bank_statement";if(n.includes("invoice"))return"invoice";if(n.includes("receipt"))return"receipt";if(n.includes("bill"))return"bill";return"other";}
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const workspace=await getCurrentWorkspace(supabase,user.id);if(!workspace)return NextResponse.json({error:"Workspace not found"},{status:404});
 if(workspace.role==="viewer")return NextResponse.json({error:"Your workspace role is read-only. Ask an owner or admin to upload documents."},{status:403});
 const form=await request.formData();const file=form.get("file");const requestedKind=form.get("kind");const requestedProjectId=typeof form.get("project_id")==="string"?String(form.get("project_id")):"";
 if(!(file instanceof File))return NextResponse.json({error:"Choose a file to upload."},{status:400});
 if(file.size<=0||file.size>25*1024*1024)return NextResponse.json({error:"Files must be between 1 byte and 25 MB."},{status:413});
 const ext=file.name.split(".").pop()?.toLowerCase()??"";const mime=types[ext];if(!mime)return NextResponse.json({error:"Unsupported file extension."},{status:415});
 const bytes=Buffer.from(await file.arrayBuffer());if(!validContent(ext,bytes))return NextResponse.json({error:"The file contents do not match the file extension. Please choose a valid document."},{status:415});
 const sha256=createHash("sha256").update(bytes).digest("hex");
 const {data:duplicate,error:duplicateError}=await supabase.from("documents").select("id,original_filename").eq("workspace_id",workspace.id).eq("sha256",sha256).maybeSingle();
 if(duplicateError)return NextResponse.json({error:"Could not check whether this file is already stored."},{status:500});
 if(duplicate)return NextResponse.json({error:"This exact file is already stored in this workspace.",duplicate:duplicate.original_filename},{status:409});
 let projectId:string|null=null;if(requestedProjectId){const {data:project,error:projectError}=await supabase.from("projects").select("id").eq("id",requestedProjectId).eq("workspace_id",workspace.id).maybeSingle();if(projectError||!project)return NextResponse.json({error:"The selected project was not found in this workspace."},{status:400});projectId=project.id;}
 const id=randomUUID();const storagePath=workspace.id+"/"+id+"."+ext;
 // The user is authenticated and workspace role-checked above. Use the server-only
 // service client for this private bucket write; do not rely on the caller's Storage INSERT policy.
 const admin=createAdminClient();
 const {error:storageError}=await admin.storage.from("billora-documents").upload(storagePath,bytes,{contentType:mime,upsert:false});
 if(storageError){console.error("[document-upload] Storage upload failed:",storageError.message);return NextResponse.json({error:"Could not store the file securely: "+storageError.message.slice(0,220)},{status:500});}
 const kinds=["receipt","invoice","bank_statement","bill","contract","other"];
 const selected=kinds.includes(String(requestedKind))?String(requestedKind):kind(file.name);
 const {data:doc,error}=await supabase.from("documents").insert({workspace_id:workspace.id,project_id:projectId,uploaded_by:user.id,kind:selected,original_filename:file.name.slice(0,255),storage_path:storagePath,mime_type:mime,size_bytes:bytes.length,sha256,source_type:"upload",review_status:"needs_review"}).select("id,original_filename,kind,mime_type,size_bytes,sha256,created_at,review_status,vendor_name,total_amount,currency,storage_path,document_date,extraction_status,extraction_error,extraction_data,project_id").single();
 if(error){await admin.storage.from("billora-documents").remove([storagePath]);console.error("[document-upload] Document metadata insert failed:",error.message);return NextResponse.json({error:"File metadata could not be saved: "+error.message.slice(0,220)},{status:500});}
 return NextResponse.json({document:doc});
}
