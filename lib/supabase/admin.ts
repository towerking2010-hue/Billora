import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 // Environment values pasted from dashboards can contain accidental spaces or line breaks.
 // Strip whitespace before constructing the Authorization header.
 const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/\s+/g, "");
 if (!url || !serviceKey) throw new Error("Server-side Supabase service configuration is missing.");
 return createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
}
