import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUserRole, type UserRole } from "@/lib/types";

export interface RequiredProfile {
  userId: string;
  roasteryId: string;
  role: UserRole;
  email: string;
}

// Call from server components / API routes that require an authenticated user
// with a valid profile. Redirects to /login if either is missing.
export async function getRequiredProfile(): Promise<RequiredProfile> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("roastery_id, role, email")
    .eq("id", user.id)
    .single();

  if (!profile || !isUserRole(profile.role)) redirect("/login");

  return {
    userId: user.id,
    roasteryId: profile.roastery_id as string,
    role: profile.role,
    email: (profile.email ?? user.email ?? "") as string,
  };
}
