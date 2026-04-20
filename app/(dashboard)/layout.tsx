import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/app/components/AppShell";
import { isUserRole } from "@/lib/types";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch profile (role + email + roastery_id)
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email, roastery_id")
    .eq("id", user.id)
    .single();

  if (!profile) {
    // Profile missing — sign out and redirect
    await supabase.auth.signOut();
    redirect("/login");
  }

  if (!isUserRole(profile.role)) {
    await supabase.auth.signOut();
    redirect("/login");
  }

  return (
    <AppShell
      userRole={profile.role}
      userEmail={profile.email ?? user.email ?? ""}
      roasteryId={profile.roastery_id as string}
    >
      {children}
    </AppShell>
  );
}
