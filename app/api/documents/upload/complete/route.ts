import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentWorkspace } from "@/lib/workspaces/current";

export const runtime = "nodejs";
function validContent(ext:string,b:Buffer){
 if(ext==="pdf")return b.subarray(0,5).toString()==="%PDF-";
 if(ext==="jpg"||ext==="jpeg")return b[0]===255&&b[1]===216&&b[2]===255;
 if(ext==="png")return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(ext==="webp")return b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP";
 if(ext==="txt"||ext==="csv"){try{new TextDecoder("utf-8",{fatal:true}).decode(b);return !b.includes(0);}catch{return false;}}
 if(ext==="xls")return b.subarray(0,8).equals(Buffer.from([208,207,17,224,161,177,26,225]));
 if(ext==="xlsx")return b[0]===80&&b[1]===75;
 return false;
}
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const workspace=await getCurrentWorkspace(supabase,user.id);
 if(!workspace)return NextResponse.json({error:"Workspace not found"},{status:404});
 if(workspace.role==="viewer")return NextResponse.json({error:"Your workspace role is read-only."},{status:403});
 const body=await request.json().catch(()=>null);
 const id=String(body?.id??"");const filename=String(body?.filename??"").slice(0,255);
 const path=String(body?.path??"");const mime=String(body?.mimeType??"");const size=Number(body?.size);
 const ext=filename.split(".").pop()?.toLowerCase()??"";
 const expectedMime:Record<string,string>={pdf:"application/pdf",txt:"text/plain",csv:"text/csv",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",xls:"application/vnd.ms-excel",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"};
 if(!id||!filename||expectedMime[ext]!==mime||!path.startsWith(workspace.id+"/"+id+".")||!Number.isSafeInteger(size)||size<1||size>25*1024*1024)return NextResponse.json({error:"Invalid upload metadata."},{status:400});
 const admin=createAdminClient();
 const {data:file,error:downloadError}=await admin.storage.from("billora-documents").download(path);
 if(downloadError||!file)return NextResponse.json({error:"The uploaded object could not be verified in private storage."},{status:400});
 const bytes=Buffer.from(await file.arrayBuffer());
 if(bytes.length!==size||!validContent(ext,bytes)) {await admin.storage.from("billora-documents").remove([path]);return NextResponse.json({error:"The stored file size or content signature is invalid."},{status:415});}
 const sha256=createHash("sha256").update(bytes).digest("hex");
 const {data:duplicate}=await supabase.from("documents").select("id,original_filename").eq("workspace_id",workspace.id).eq("sha256",sha256).maybeSingle();
 if(duplicate){await admin.storage.from("billora-documents").remove([path]);return NextResponse.json({error:"This exact file is already stored as "+duplicate.original_filename+"."},{status:409});}
 let projectId:string|null=null;
 if(typeof body?.projectId==="string"&&body.projectId){
  const {data:project}=await supabase.from("projects").select("id").eq("id",body.projectId).eq("workspace_id",workspace.id).maybeSingle();
  if(!project){await admin.storage.from("billora-documents").remove([path]);return NextResponse.json({error:"Project not found."},{status:400});}
  projectId=project.id;
 }
 const {data:doc,error}=await supabase.from("documents").insert({
  id,workspace_id:workspace.id,project_id:projectId,uploaded_by:user.id,
  kind:["receipt","invoice","bank_statement","bill","contract","other"].includes(body?.kind)?body.kind:"other",
  original_filename:filename,storage_path:path,mime_type:mime,size_bytes:bytes.length,sha256,
  source_type:"upload",review_status:"needs_review"
 }).select("id,original_filename,kind,mime_type,size_bytes,sha256,created_at,review_status,vendor_name,total_amount,currency,storage_path,document_date,extraction_status,extraction_error,extraction_data,project_id").single();
 if(error){await admin.storage.from("billora-documents").remove([path]);return NextResponse.json({error:"Could not save document metadata: "+error.message},{status:500});}
 return NextResponse.json({document:doc});
}
