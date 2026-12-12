import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next") ?? "/";
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return NextResponse.redirect(new URL("/login?error=auth_callback", origin));

      const invitationId = user.user_metadata?.billora_invitation_id;
      if (typeof invitationId === "string") {
        const { data: invitedWorkspaceId, error: invitationError } = await supabase.rpc("accept_workspace_invitation", { invitation_id: invitationId });
        if (invitationError) return NextResponse.redirect(new URL("/login?error=workspace_invitation", origin));
        const response = NextResponse.redirect(new URL(next, origin));
        if (typeof invitedWorkspaceId === "string") response.cookies.set("billora_workspace_id", invitedWorkspaceId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
        return response;
      }

      // A confirmed new signup must always have a workspace before entering the app.
      const { data: memberships, error: membershipError } = await supabase
        .from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1);
      if (membershipError) return NextResponse.redirect(new URL("/login?error=workspace_setup", origin));
      if (!memberships?.length) {
        const { error: createError } = await supabase.rpc("create_workspace", {
          workspace_name: "My workspace",
          workspace_type: "personal",
          workspace_currency: "AED",
        });
        if (createError) return NextResponse.redirect(new URL("/login?error=workspace_setup", origin));
      }
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth_callback", origin));
}
