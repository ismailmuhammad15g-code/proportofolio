import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Standard client for public queries
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Admin client for backend CRUD (only available server-side)
export const supabaseAdmin = supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
      },
    })
  : supabase;

/**
 * Fetches a file's content from GitHub and decodes it.
 */
export async function fetchFileFromGitHub(filePath: string): Promise<string> {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER || "mariamazhari";
  const repo = process.env.GITHUB_REPO || "portfolio-assets";

  if (!token) {
    throw new Error("GITHUB_TOKEN is not configured in environment.");
  }

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
    },
    next: { revalidate: 60 }, // cache for 60 seconds
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch file from GitHub: ${res.statusText}`);
  }

  const data = await res.json();
  const content = Buffer.from(data.content, "base64").toString("utf8");
  return content;
}

/**
 * Saves or updates a file on GitHub by committing it.
 * Returns the download URL.
 */
export async function saveFileToGitHub(
  filePath: string,
  content: string,
  message: string
): Promise<string> {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER || "mariamazhari";
  const repo = process.env.GITHUB_REPO || "portfolio-assets";

  if (!token) {
    throw new Error("GITHUB_TOKEN is not configured in environment.");
  }

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;

  // Check if file exists to get SHA
  let sha: string | undefined;
  try {
    const checkRes = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });
    if (checkRes.ok) {
      const data = await checkRes.json();
      sha = data.sha;
    }
  } catch (err) {
    console.error("Error checking file existence in GitHub:", err);
  }

  // Convert content to base64
  const base64Content = Buffer.from(content, "utf8").toString("base64");

  const putRes = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      content: base64Content,
      sha,
    }),
  });

  if (!putRes.ok) {
    const errorText = await putRes.text();
    throw new Error(
      `Failed to save file to GitHub: ${putRes.statusText} - ${errorText}`
    );
  }

  const putData = await putRes.json();
  return putData.content.download_url; // raw content URL
}

/**
 * Deletes a file from GitHub.
 */
export async function deleteFileFromGitHub(
  filePath: string,
  message: string
): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER || "mariamazhari";
  const repo = process.env.GITHUB_REPO || "portfolio-assets";

  if (!token) {
    throw new Error("GITHUB_TOKEN is not configured in environment.");
  }

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;

  // Get the file SHA first
  const getRes = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
    },
  });

  if (!getRes.ok) {
    if (getRes.status === 404) return; // File already deleted or doesn't exist
    throw new Error(
      `Failed to get file from GitHub for deletion: ${getRes.statusText}`
    );
  }

  const data = await getRes.json();
  const sha = data.sha;

  const delRes = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      sha,
    }),
  });

  if (!delRes.ok) {
    const errorText = await delRes.text();
    throw new Error(
      `Failed to delete file from GitHub: ${delRes.statusText} - ${errorText}`
    );
  }
}

/**
 * Fetch all projects from Supabase metadata, sorted by start_date descending.
 */
export async function getProjects(): Promise<any[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("projects")
      .select("*")
      .order("start_date", { ascending: false });

    if (error || !data) return [];

    return data.map((p) => ({
      id: p.id,
      companyName: p.company_name,
      type: p.type,
      category: p.category || [],
      shortDescription: p.short_description,
      websiteLink: p.website_link || undefined,
      githubLink: p.github_link || undefined,
      techStack: p.tech_stack || [],
      startDate: new Date(p.start_date),
      endDate: new Date(p.end_date),
      companyLogoImg: p.company_logo_img,
      pagesInfoArr: p.pages_info || [],
      githubFilePath: p.github_file_path,
    }));
  } catch (err) {
    console.error("Error in getProjects:", err);
    return [];
  }
}

/**
 * Fetch featured projects from Supabase (first 3).
 */
export async function getFeaturedProjects(): Promise<any[]> {
  const all = await getProjects();
  return all.slice(0, 3);
}
