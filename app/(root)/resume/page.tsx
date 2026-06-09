import { redirect } from "next/navigation";
import Link from "next/link";
import { fetchFileFromGitHub } from "@/lib/db";
import { Icons } from "@/components/common/icons";

export const revalidate = 0;

export default async function ResumePage() {
  let resumeLink = "";
  try {
    const configStr = await fetchFileFromGitHub("settings/config.json");
    const config = JSON.parse(configStr);
    resumeLink = config.resumeLink || "";
  } catch (err) {
    console.log("Failed to fetch resume settings from GitHub, using default.");
  }

  // Fallback to the environment variable if configured
  if (!resumeLink || !resumeLink.startsWith("http")) {
    const envFallback = process.env.NEXT_PUBLIC_RESUME_LINK;
    if (envFallback && envFallback.startsWith("http")) {
      resumeLink = envFallback;
    }
  }

  if (resumeLink && resumeLink.startsWith("http")) {
    redirect(resumeLink);
  }

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center container max-w-lg text-center px-4 py-16">
      <div className="p-4 bg-primary/10 rounded-full text-primary mb-6 animate-pulse">
        <Icons.post className="h-12 w-12" />
      </div>
      <h1 className="font-heading text-3xl mb-4">Resume Configuration</h1>
      <p className="text-muted-foreground mb-8 leading-relaxed">
        Welcome! No active resume link has been configured for this portfolio yet. 
        Please log into the Admin Dashboard to set up your resume link.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
        <Link href="/admin" className="flex-1 max-w-[200px]">
          <span className="inline-flex w-full justify-center items-center px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer">
            Go to Admin
          </span>
        </Link>
        <Link href="/" className="flex-1 max-w-[200px]">
          <span className="inline-flex w-full justify-center items-center px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm font-semibold hover:bg-muted transition-colors cursor-pointer">
            Back to Home
          </span>
        </Link>
      </div>
    </div>
  );
}
