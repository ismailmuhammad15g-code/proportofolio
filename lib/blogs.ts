import { supabaseAdmin, fetchFileFromGitHub } from "./db";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkHtml from "remark-html";

export interface BlogFrontmatter {
  title: string;
  date: string;
  description: string;
  tags: string[];
  coverImage?: string;
  readingTime?: number;
  featured?: boolean;
}

export interface BlogMeta extends BlogFrontmatter {
  slug: string;
}

export interface BlogPost extends BlogMeta {
  contentHtml: string;
}

/** Returns all blog slugs */
export async function getAllBlogSlugs(): Promise<string[]> {
  try {
    const { data, error } = await supabaseAdmin.from("blogs").select("id");
    if (error || !data) return [];
    return data.map((b) => b.id);
  } catch (err) {
    console.error("Error in getAllBlogSlugs:", err);
    return [];
  }
}

/** Returns metadata for all blogs, sorted newest first */
export async function getAllBlogsMeta(): Promise<BlogMeta[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("blogs")
      .select("*")
      .order("date", { ascending: false });

    if (error || !data) return [];
    return data.map(
      (b) =>
        ({
          slug: b.id,
          title: b.title,
          date: b.date,
          description: b.description,
          tags: b.tags || [],
          coverImage: b.cover_image || undefined,
          readingTime: b.reading_time,
          featured: b.featured,
        }) as BlogMeta
    );
  } catch (err) {
    console.error("Error in getAllBlogsMeta:", err);
    return [];
  }
}

/** Returns full blog post (metadata + parsed HTML content) for a given slug */
export async function getBlogPost(slug: string): Promise<BlogPost> {
  const { data: blog, error } = await supabaseAdmin
    .from("blogs")
    .select("*")
    .eq("id", slug)
    .single();

  if (error || !blog) {
    throw new Error(`Blog post not found: ${slug}`);
  }

  // Fetch the file from GitHub
  const raw = await fetchFileFromGitHub(blog.github_file_path);

  // Parse markdown content and frontmatter
  const { data, content } = matter(raw);

  const processed = await remark()
    .use(remarkGfm)
    .use(remarkHtml, { sanitize: false })
    .process(content);

  const contentHtml = processed.toString();

  return {
    slug,
    title: blog.title || data.title || "",
    date: blog.date || data.date || "",
    description: blog.description || data.description || "",
    tags: blog.tags || data.tags || [],
    coverImage: blog.cover_image || data.coverImage || undefined,
    readingTime: blog.reading_time || data.readingTime || 5,
    featured: blog.featured || data.featured || false,
    contentHtml,
  };
}

/** Returns the featured blogs (marked featured: true), falling back to the latest 3 */
export async function getFeaturedBlogs(): Promise<BlogMeta[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("blogs")
      .select("*")
      .eq("featured", true)
      .order("date", { ascending: false })
      .limit(3);

    if (error || !data || data.length === 0) {
      const all = await getAllBlogsMeta();
      return all.slice(0, 3);
    }

    return data.map(
      (b) =>
        ({
          slug: b.id,
          title: b.title,
          date: b.date,
          description: b.description,
          tags: b.tags || [],
          coverImage: b.cover_image || undefined,
          readingTime: b.reading_time,
          featured: b.featured,
        }) as BlogMeta
    );
  } catch (err) {
    console.error("Error in getFeaturedBlogs:", err);
    return [];
  }
}

/** Estimates reading time from raw markdown content */
export function estimateReadingTime(content: string): number {
  const wordsPerMinute = 200;
  const wordCount = content.trim().split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
}
