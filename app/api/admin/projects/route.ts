import { NextResponse } from "next/server";
import {
  supabaseAdmin,
  saveFileToGitHub,
  deleteFileFromGitHub,
} from "@/lib/db";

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

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (id) {
      const { data: project, error } = await supabaseAdmin
        .from("projects")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !project) {
        return NextResponse.json(
          { error: "Project not found" },
          { status: 404 }
        );
      }

      const { fetchFileFromGitHub } = await import("@/lib/db");
      let paragraphs: string[] = [];
      let bullets: string[] = [];
      try {
        const detailsStr = await fetchFileFromGitHub(project.github_file_path);
        const details = JSON.parse(detailsStr);
        paragraphs = details.paragraphs || [];
        bullets = details.bullets || [];
      } catch (err) {
        console.error("Failed to fetch GitHub project details:", err);
      }

      return NextResponse.json({
        ...project,
        companyName: project.company_name,
        shortDescription: project.short_description,
        websiteLink: project.website_link,
        githubLink: project.github_link,
        techStack: project.tech_stack,
        startDate: project.start_date,
        endDate: project.end_date,
        companyLogoImg: project.company_logo_img,
        pagesInfoArr: project.pages_info,
        paragraphs,
        bullets,
      });
    }

    const { data: projects, error } = await supabaseAdmin
      .from("projects")
      .select("*")
      .order("start_date", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(projects);
  } catch (err: any) {
    console.error("GET PROJECTS EXCEPTION:", err);
    return NextResponse.json({ error: err.message, stack: err.stack }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const isAuthorized = await verifySession(request);
    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      id,
      companyName,
      type,
      category,
      shortDescription,
      websiteLink,
      githubLink,
      techStack,
      startDate,
      endDate,
      companyLogoImg,
      pagesInfoArr,
      paragraphs,
      bullets,
    } = body;

    if (
      !id ||
      !companyName ||
      !type ||
      !category ||
      !shortDescription ||
      !startDate ||
      !endDate ||
      !companyLogoImg ||
      !paragraphs ||
      !bullets
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const githubPath = `projects/${id}.json`;

    // 1. Commit description details (paragraphs/bullets) to GitHub
    const detailsJson = JSON.stringify({ paragraphs, bullets }, null, 2);
    await saveFileToGitHub(
      githubPath,
      detailsJson,
      `Create project details: ${companyName}`
    );

    // 2. Insert metadata to Supabase
    const { error: insertError } = await supabaseAdmin.from("projects").insert([
      {
        id,
        company_name: companyName,
        type,
        category: category || [],
        short_description: shortDescription,
        website_link: websiteLink || null,
        github_link: githubLink || null,
        tech_stack: techStack || [],
        start_date: startDate,
        end_date: endDate,
        company_logo_img: companyLogoImg,
        pages_info: pagesInfoArr || [],
        github_file_path: githubPath,
      },
    ]);

    if (insertError) {
      // Cleanup GitHub file if db insert fails
      try {
        await deleteFileFromGitHub(
          githubPath,
          `Rollback: Delete project: ${companyName}`
        );
      } catch (e) {
        console.error("Failed to rollback GitHub file commit:", e);
      }
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    console.error("POST PROJECT EXCEPTION:", err);
    return NextResponse.json({ error: err.message, stack: err.stack }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const isAuthorized = await verifySession(request);
    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      id,
      companyName,
      type,
      category,
      shortDescription,
      websiteLink,
      githubLink,
      techStack,
      startDate,
      endDate,
      companyLogoImg,
      pagesInfoArr,
      paragraphs,
      bullets,
    } = body;

    if (
      !id ||
      !companyName ||
      !type ||
      !category ||
      !shortDescription ||
      !startDate ||
      !endDate ||
      !companyLogoImg ||
      !paragraphs ||
      !bullets
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const githubPath = `projects/${id}.json`;

    // 1. Commit updated description details to GitHub
    const detailsJson = JSON.stringify({ paragraphs, bullets }, null, 2);
    await saveFileToGitHub(
      githubPath,
      detailsJson,
      `Update project details: ${companyName}`
    );

    // 2. Update metadata in Supabase
    const { error: updateError } = await supabaseAdmin
      .from("projects")
      .update({
        company_name: companyName,
        type,
        category: category || [],
        short_description: shortDescription,
        website_link: websiteLink || null,
        github_link: githubLink || null,
        tech_stack: techStack || [],
        start_date: startDate,
        end_date: endDate,
        company_logo_img: companyLogoImg,
        pages_info: pagesInfoArr || [],
        github_file_path: githubPath,
      })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    console.error("PUT PROJECT EXCEPTION:", err);
    return NextResponse.json({ error: err.message, stack: err.stack }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const isAuthorized = await verifySession(request);
    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const githubPath = `projects/${id}.json`;

    // 1. Delete file from GitHub
    try {
      await deleteFileFromGitHub(githubPath, `Delete project ID: ${id}`);
    } catch (err) {
      console.error("Failed to delete file from GitHub during deletion:", err);
    }

    // 2. Delete metadata from Supabase
    const { error: deleteError } = await supabaseAdmin
      .from("projects")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE PROJECT EXCEPTION:", err);
    return NextResponse.json({ error: err.message, stack: err.stack }, { status: 500 });
  }
}
