import { createClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client.
 * Bypasses RLS — only use server-side in trusted API routes.
 * NEVER import this in Client Components or expose to the browser.
 *
 * Use for:
 *   - Inviting users (auth.admin.inviteUserByEmail)
 *   - Deactivating users (auth.admin.updateUserById)
 *   - Any operation that requires bypassing RLS
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
