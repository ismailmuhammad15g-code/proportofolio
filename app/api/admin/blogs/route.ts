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
      const { data: blog, error } = await supabaseAdmin
        .from("blogs")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !blog) {
        return NextResponse.json({ error: "Blog not found" }, { status: 404 });
      }

      const { fetchFileFromGitHub } = await import("@/lib/db");
      let content = "";
      try {
        content = await fetchFileFromGitHub(blog.github_file_path);
      } catch (err) {
        console.error("Failed to fetch GitHub file:", err);
      }

      // Strip frontmatter
      let markdownBody = content;
      const matterRegex = /^---([\s\S]*?)---/;
      const match = content.match(matterRegex);
      if (match) {
        markdownBody = content.substring(match[0].length).trim();
      }

      return NextResponse.json({ ...blog, content: markdownBody });
    }

    const { data: blogs, error } = await supabaseAdmin
      .from("blogs")
      .select("*")
      .order("date", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(blogs);
  } catch (err: any) {
    console.error("GET BLOGS EXCEPTION:", err);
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
      title,
      description,
      date,
      tags,
      coverImage,
      readingTime,
      featured,
      content,
    } = body;

    if (!id || !title || !description || !date || !content) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const githubPath = `blogs/${id}.md`;

    // 1. Commit markdown content to GitHub
    // Construct frontmatter in the committed file
    const tagsStr = JSON.stringify(tags || []);
    const frontmatter = `---
title: "${title.replace(/"/g, '\\"')}"
date: "${date}"
description: "${description.replace(/"/g, '\\"')}"
tags: ${tagsStr}
coverImage: "${coverImage || ""}"
readingTime: ${readingTime || 5}
featured: ${featured || false}
---

${content}`;

    await saveFileToGitHub(githubPath, frontmatter, `Create blog post: ${title}`);

    // 2. Insert metadata to Supabase
    const { error: insertError } = await supabaseAdmin.from("blogs").insert([
      {
        id,
        title,
        description,
        date,
        tags: tags || [],
        cover_image: coverImage || null,
        reading_time: readingTime || 5,
        featured: featured || false,
        github_file_path: githubPath,
      },
    ]);

    if (insertError) {
      // Cleanup GitHub file if db insert fails
      try {
        await deleteFileFromGitHub(githubPath, `Rollback: Delete blog: ${title}`);
      } catch (e) {
        console.error("Failed to rollback GitHub file commit:", e);
      }
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    console.error("POST BLOG EXCEPTION:", err);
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
      title,
      description,
      date,
      tags,
      coverImage,
      readingTime,
      featured,
      content,
    } = body;

    if (!id || !title || !description || !date || !content) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const githubPath = `blogs/${id}.md`;

    // 1. Commit updated markdown content to GitHub
    const tagsStr = JSON.stringify(tags || []);
    const frontmatter = `---
title: "${title.replace(/"/g, '\\"')}"
date: "${date}"
description: "${description.replace(/"/g, '\\"')}"
tags: ${tagsStr}
coverImage: "${coverImage || ""}"
readingTime: ${readingTime || 5}
featured: ${featured || false}
---

${content}`;

    await saveFileToGitHub(githubPath, frontmatter, `Update blog post: ${title}`);

    // 2. Update metadata in Supabase
    const { error: updateError } = await supabaseAdmin
      .from("blogs")
      .update({
        title,
        description,
        date,
        tags: tags || [],
        cover_image: coverImage || null,
        reading_time: readingTime || 5,
        featured: featured || false,
        github_file_path: githubPath,
      })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    console.error("PUT BLOG EXCEPTION:", err);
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

    const githubPath = `blogs/${id}.md`;

    // 1. Delete file from GitHub
    try {
      await deleteFileFromGitHub(githubPath, `Delete blog post ID: ${id}`);
    } catch (err) {
      console.error("Failed to delete file from GitHub during deletion:", err);
    }

    // 2. Delete metadata from Supabase
    const { error: deleteError } = await supabaseAdmin
      .from("blogs")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE BLOG EXCEPTION:", err);
    return NextResponse.json({ error: err.message, stack: err.stack }, { status: 500 });
  }
}
