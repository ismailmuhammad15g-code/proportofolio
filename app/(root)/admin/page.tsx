import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/db";
import AdminDashboard from "./admin-dashboard";

async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default async function AdminPage() {
  const { data: settings, error } = await supabaseAdmin
    .from("admin_settings")
    .select("*")
    .order("id", { ascending: true })
    .limit(1);

  const isInitialized = !!(settings && settings.length > 0);

  let isLoggedIn = false;
  if (isInitialized) {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("admin_session")?.value;
    if (sessionToken) {
      const expectedSession = await sha256(
        settings[0].password_hash + "mariam_session_salt"
      );
      isLoggedIn = sessionToken === expectedSession;
    }
  }

  return (
    <AdminDashboard
      isInitialized={isInitialized}
      initialIsLoggedIn={isLoggedIn}
    />
  );
}
