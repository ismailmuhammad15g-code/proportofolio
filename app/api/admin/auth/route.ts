import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";

async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function GET() {
  try {
    const { data: settings, error } = await supabaseAdmin
      .from("admin_settings")
      .select("id")
      .limit(1);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ isInitialized: settings.length > 0 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { password } = await request.json();
    if (!password) {
      return NextResponse.json(
        { error: "Password is required" },
        { status: 400 }
      );
    }

    const { data: settings, error } = await supabaseAdmin
      .from("admin_settings")
      .select("*")
      .order("id", { ascending: true })
      .limit(1);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const passwordHash = await sha256(password);

    if (settings.length === 0) {
      // Setup initial password
      const { error: insertError } = await supabaseAdmin
        .from("admin_settings")
        .insert([{ password_hash: passwordHash }]);

      if (insertError) {
        return NextResponse.json(
          { error: insertError.message },
          { status: 500 }
        );
      }

      const sessionToken = await sha256(passwordHash + "mariam_session_salt");
      const response = NextResponse.json({
        success: true,
        message: "Initial password configured",
      });

      response.cookies.set("admin_session", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 1 week
      });
      return response;
    } else {
      const dbHash = settings[0].password_hash;
      if (dbHash === passwordHash) {
        const sessionToken = await sha256(passwordHash + "mariam_session_salt");
        const response = NextResponse.json({ success: true });

        response.cookies.set("admin_session", sessionToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          path: "/",
          maxAge: 60 * 60 * 24 * 7, // 1 week
        });
        return response;
      } else {
        return NextResponse.json(
          { error: "Incorrect password" },
          { status: 401 }
        );
      }
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    const sessionToken = cookieHeader
      .split("; ")
      .find((row) => row.startsWith("admin_session="))
      ?.split("=")[1];

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: settings, error } = await supabaseAdmin
      .from("admin_settings")
      .select("*")
      .order("id", { ascending: true })
      .limit(1);

    if (error || settings.length === 0) {
      return NextResponse.json(
        { error: "Admin settings not found" },
        { status: 500 }
      );
    }

    const dbHash = settings[0].password_hash;
    const expectedSession = await sha256(dbHash + "mariam_session_salt");
    if (sessionToken !== expectedSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current and new password are required" },
        { status: 400 }
      );
    }

    const currentHash = await sha256(currentPassword);
    if (currentHash !== dbHash) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 401 }
      );
    }

    const newHash = await sha256(newPassword);
    const { error: updateError } = await supabaseAdmin
      .from("admin_settings")
      .update({ password_hash: newHash })
      .eq("id", settings[0].id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    const newSessionToken = await sha256(newHash + "mariam_session_salt");
    const response = NextResponse.json({
      success: true,
      message: "Password updated successfully",
    });

    response.cookies.set("admin_session", newSessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 1 week
    });
    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
