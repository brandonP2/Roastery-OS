import { config } from "dotenv";
config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const ADMIN_EMAIL = "admin@roastery.dev";
const ADMIN_PASSWORD = "Admin1234!";
const ROASTERY_NAME = "Demo Roastery";

async function main() {
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Create roastery (idempotent: skip if name exists)
  let roasteryId: string;
  const { data: existing } = await supabase
    .from("roasteries")
    .select("id")
    .eq("name", ROASTERY_NAME)
    .maybeSingle();

  if (existing) {
    roasteryId = existing.id;
    console.log("✓ Roastery already exists:", roasteryId);
  } else {
    const { data: roastery, error } = await supabase
      .from("roasteries")
      .insert({ name: ROASTERY_NAME })
      .select("id")
      .single();
    if (error) throw new Error(`Roastery insert failed: ${error.message}`);
    roasteryId = roastery.id;
    console.log("✓ Roastery created:", roasteryId);
  }

  // 2. Create auth user (idempotent: delete then recreate)
  const { data: userList } = await supabase.auth.admin.listUsers();
  const existingUser = userList?.users.find((u) => u.email === ADMIN_EMAIL);

  let userId: string;
  if (existingUser) {
    userId = existingUser.id;
    console.log("✓ Auth user already exists:", userId);
  } else {
    const { data: newUser, error } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
    });
    if (error) throw new Error(`Auth user creation failed: ${error.message}`);
    userId = newUser.user.id;
    console.log("✓ Auth user created:", userId);
  }

  // 3. Upsert profile with admin role
  const { error: profileError } = await supabase.from("profiles").upsert(
    {
      id: userId,
      roastery_id: roasteryId,
      email: ADMIN_EMAIL,
      full_name: "Admin User",
      role: "admin",
    },
    { onConflict: "id" }
  );
  if (profileError) throw new Error(`Profile upsert failed: ${profileError.message}`);
  console.log("✓ Profile upserted with role: admin");

  console.log("\n══════════════════════════════");
  console.log("  Admin account ready");
  console.log("══════════════════════════════");
  console.log("  Email:    ", ADMIN_EMAIL);
  console.log("  Password: ", ADMIN_PASSWORD);
  console.log("  Roastery: ", ROASTERY_NAME);
  console.log("══════════════════════════════\n");
}

main().catch((err) => {
  console.error("✗", err.message);
  process.exit(1);
});
