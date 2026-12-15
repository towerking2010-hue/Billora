import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWorkspace } from "@/lib/workspaces/current";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const mimeByExt: Record<string,string> = {
 pdf:"application/pdf", txt:"text/plain", csv:"text/csv", jpg:"image/jpeg",
 jpeg:"image/jpeg", png:"image/png", webp:"image/webp",
 xls:"application/vnd.ms-excel",
 xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
};
export async function POST(request: Request) {
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const workspace=await getCurrentWorkspace(supabase,user.id);
 if(!workspace)return NextResponse.json({error:"Workspace not found"},{status:404});
 if(workspace.role==="viewer")return NextResponse.json({error:"Your workspace role is read-only."},{status:403});
 const body=await request.json().catch(()=>null);
 const filename=typeof body?.filename==="string"?body.filename.slice(0,255):"";
 const size=Number(body?.size);
 const ext=filename.split(".").pop()?.toLowerCase()??"";
 const mime=mimeByExt[ext];
 if(!filename||!mime||body?.mimeType!==mime)return NextResponse.json({error:"Unsupported file type or MIME mismatch."},{status:415});
 if(!Number.isSafeInteger(size)||size<1||size>25*1024*1024)return NextResponse.json({error:"Files must be between 1 byte and 25 MB."},{status:413});
 let projectId:string|null=null;
 if(typeof body?.projectId==="string"&&body.projectId){
  const {data:project}=await supabase.from("projects").select("id").eq("id",body.projectId).eq("workspace_id",workspace.id).maybeSingle();
  if(!project)return NextResponse.json({error:"The selected project was not found in this workspace."},{status:400});
  projectId=project.id;
 }
 const id=randomUUID();const path=workspace.id+"/"+id+"."+ext;
 // Storage intentionally has no direct browser INSERT policy. Create the
 // one-file signed token only after checking this user's workspace edit role.
 const admin=createAdminClient();
 const {data,error}=await admin.storage.from("billora-documents").createSignedUploadUrl(path,{upsert:false});
 if(error||!data?.token)return NextResponse.json({error:"Could not prepare a secure upload. "+(error?.message??"")},{status:500});
 return NextResponse.json({id,path,token:data.token,kind:["receipt","invoice","bank_statement","bill","contract","other"].includes(body?.kind)?body.kind:"other",projectId});
}
