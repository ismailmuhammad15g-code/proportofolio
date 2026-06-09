import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";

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

export async function POST(request: Request) {
  try {
    const isAuthorized = await verifySession(request);
    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const imageFile = formData.get("image");

    if (!imageFile || !(imageFile instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "ImgBB API key is not configured" },
        { status: 500 }
      );
    }

    // Forward image to ImgBB
    const imgbbFormData = new FormData();
    imgbbFormData.append("image", imageFile);

    const imgbbRes = await fetch(
      `https://api.imgbb.com/1/upload?key=${apiKey}`,
      {
        method: "POST",
        body: imgbbFormData,
      }
    );

    if (!imgbbRes.ok) {
      const errorText = await imgbbRes.text();
      return NextResponse.json(
        {
          error: `ImgBB upload failed: ${imgbbRes.statusText} - ${errorText}`,
        },
        { status: 500 }
      );
    }

    const imgbbData = await imgbbRes.json();
    return NextResponse.json({
      success: true,
      url: imgbbData.data.url,
      displayUrl: imgbbData.data.display_url,
      deleteUrl: imgbbData.data.delete_url,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
