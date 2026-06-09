import { NextResponse } from "next/server";
import { supabaseAdmin, fetchFileFromGitHub, saveFileToGitHub } from "@/lib/db";

async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifySession(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get("cookie") || "";
  const sessionToken = cookieHeader
    .split("; ")
    .find((row) => row.startsWith("admin_session="))
    ?.split("=")[1];

  if (!sessionToken) return false;

  const { data: settings } = await supabaseAdmin
    .from("admin_settings")
    .select("password_hash")
    .limit(1);

  if (!settings || settings.length === 0) return false;

  const expectedSession = await sha256(
    settings[0].password_hash + "mariam_session_salt"
  );
  return sessionToken === expectedSession;
}

export async function GET(request: Request) {
  try {
    const isAuthorized = await verifySession(request);
    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let resumeLink = "";
    try {
      const configStr = await fetchFileFromGitHub("settings/config.json");
      const config = JSON.parse(configStr);
      resumeLink = config.resumeLink || "";
    } catch (err) {
      console.log("No existing settings config found on GitHub. Using empty default.");
    }

    return NextResponse.json({ resumeLink });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const isAuthorized = await verifySession(request);
    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { resumeLink } = await request.json();

    await saveFileToGitHub(
      "settings/config.json",
      JSON.stringify({ resumeLink }, null, 2),
      "Update settings config"
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
