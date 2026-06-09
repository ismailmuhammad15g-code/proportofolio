"use client";

import * as React from "react";
import { useToast } from "@/components/ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/toaster";
import {
  FileText,
  Briefcase,
  Settings,
  Plus,
  Edit,
  Trash,
  LogOut,
  ArrowLeft,
  Eye,
  Check,
  ChevronDown,
} from "lucide-react";

interface AdminDashboardProps {
  isInitialized: boolean;
  initialIsLoggedIn: boolean;
}

const isBlogFormNonEmpty = (form: any) => {
  if (!form) return false;
  return !!(
    (form.id && form.id.trim()) ||
    (form.title && form.title.trim()) ||
    (form.description && form.description.trim()) ||
    form.date ||
    form.tags ||
    form.coverImage ||
    (form.content && form.content.trim())
  );
};

const isProjectFormNonEmpty = (form: any) => {
  if (!form) return false;
  return !!(
    (form.id && form.id.trim()) ||
    (form.companyName && form.companyName.trim()) ||
    (form.shortDescription && form.shortDescription.trim()) ||
    (form.websiteLink && form.websiteLink.trim()) ||
    (form.githubLink && form.githubLink.trim()) ||
    form.techStack ||
    form.startDate ||
    form.endDate ||
    form.companyLogoImg ||
    (form.pagesInfoArr && form.pagesInfoArr.length > 0) ||
    (form.paragraphs && form.paragraphs.trim()) ||
    (form.bullets && form.bullets.trim()) ||
    (form.slideTitle && form.slideTitle.trim()) ||
    (form.slideDescription && form.slideDescription.trim()) ||
    (form.slideImgUrl && form.slideImgUrl.trim())
  );
};

export default function AdminDashboard({
  isInitialized: propIsInitialized,
  initialIsLoggedIn,
}: AdminDashboardProps) {
  const { toast } = useToast();
  const [isInitialized, setIsInitialized] = React.useState(propIsInitialized);
  const [isLoggedIn, setIsLoggedIn] = React.useState(initialIsLoggedIn);
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  // Navigation tab: 'blogs' | 'projects' | 'settings'
  const [activeTab, setActiveTab] = React.useState<"blogs" | "projects" | "settings">(
    "blogs"
  );

  // Content lists
  const [blogs, setBlogs] = React.useState<any[]>([]);
  const [projects, setProjects] = React.useState<any[]>([]);

  // Edit / Add States
  const [isCreatingBlog, setIsCreatingBlog] = React.useState(false);
  const [editingBlogId, setEditingBlogId] = React.useState<string | null>(null);
  
  const [coverSource, setCoverSource] = React.useState<"url" | "upload">("url");
  const [uploadProgress, setUploadProgress] = React.useState<number | null>(null);
  const [uploading, setUploading] = React.useState(false);

  const [logoSource, setLogoSource] = React.useState<"url" | "upload">("url");
  const [logoUploadProgress, setLogoUploadProgress] = React.useState<number | null>(null);
  const [logoUploading, setLogoUploading] = React.useState(false);

  const [slideImgSource, setSlideImgSource] = React.useState<"url" | "upload">("url");
  const [slideUploadProgress, setSlideUploadProgress] = React.useState<number | null>(null);
  const [slideUploading, setSlideUploading] = React.useState(false);

  const [isRestoringDrafts, setIsRestoringDrafts] = React.useState(true);
  const [isLoaded, setIsLoaded] = React.useState(false);

  const [isCreatingProject, setIsCreatingProject] = React.useState(false);
  const [editingProjectId, setEditingProjectId] = React.useState<string | null>(null);

  const [resumeLink, setResumeLink] = React.useState("");
  const [resumeSource, setResumeSource] = React.useState<"url" | "upload">("url");
  const [resumeUploading, setResumeUploading] = React.useState(false);
  const [resumeUploadProgress, setResumeUploadProgress] = React.useState<number | null>(null);

  // Form States - Blog
  const [blogForm, setBlogForm] = React.useState({
    id: "",
    title: "",
    description: "",
    date: "",
    tags: "",
    coverImage: "",
    readingTime: 5,
    featured: false,
    content: "",
  });

  // Form States - Project
  const [projectForm, setProjectForm] = React.useState({
    id: "",
    companyName: "",
    type: "Personal", // Personal | Professional | Educational
    category: "",
    shortDescription: "",
    websiteLink: "",
    githubLink: "",
    techStack: "",
    startDate: "",
    endDate: "",
    companyLogoImg: "",
    pagesInfoArr: [] as any[],
    paragraphs: "",
    bullets: "",
    slideTitle: "",
    slideDescription: "",
    slideImgUrl: "",
  });

  // Form States - Change Password
  const [passwordForm, setPasswordForm] = React.useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Fetch Lists once logged in
  React.useEffect(() => {
    if (isLoggedIn) {
      fetchBlogs();
      fetchProjects();
      fetchSettings();
    }
  }, [isLoggedIn]);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/admin/settings");
      if (res.ok) {
        const data = await res.json();
        setResumeLink(data.resumeLink || "");
      }
    } catch (err) {
      console.error("Error fetching settings:", err);
    }
  };

  const handleSaveResumeLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeLink }),
      });

      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Success",
          description: "Resume link updated successfully",
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to update resume link",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResumeUpload = (file: File) => {
    if (!file) return;
    setResumeUploading(true);
    setResumeUploadProgress(0);

    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("image", file);

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setResumeUploadProgress(percent);
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          if (response.success && response.url) {
            setResumeLink(response.url);
            toast({
              title: "Success",
              description: "Resume uploaded successfully",
            });
          } else {
            toast({
              title: "Error",
              description: response.error || "Upload failed",
              variant: "destructive",
            });
          }
        } catch (e) {
          toast({
            title: "Error",
            description: "Failed to parse upload response",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Error",
          description: `Upload failed: ${xhr.statusText}`,
          variant: "destructive",
        });
      }
      setResumeUploading(false);
      setResumeUploadProgress(null);
    });

    xhr.addEventListener("error", () => {
      toast({
        title: "Error",
        description: "Network error during upload",
        variant: "destructive",
      });
      setResumeUploading(false);
      setResumeUploadProgress(null);
    });

    xhr.open("POST", "/api/admin/upload");
    xhr.send(formData);
  };

  // Load drafts on mount
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const savedBlogDraft = localStorage.getItem("blogFormDraft");
        if (savedBlogDraft) {
          const parsed = JSON.parse(savedBlogDraft);
          if (parsed && isBlogFormNonEmpty(parsed)) {
            console.log("Restoring blog draft:", parsed);
            setBlogForm(parsed);
            setIsCreatingBlog(true);
            setActiveTab("blogs");
          }
        }

        const savedProjectDraft = localStorage.getItem("projectFormDraft");
        if (savedProjectDraft) {
          const parsed = JSON.parse(savedProjectDraft);
          if (parsed && isProjectFormNonEmpty(parsed)) {
            console.log("Restoring project draft:", parsed);
            setProjectForm(parsed);
            setIsCreatingProject(true);
            setActiveTab("projects");
          }
        }
      } catch (err) {
        console.error("Failed to restore drafts:", err);
      } finally {
        setIsLoaded(true);
        setTimeout(() => {
          setIsRestoringDrafts(false);
        }, 500);
      }
    }
  }, []);

  // Save blog draft on change
  React.useEffect(() => {
    if (isLoaded && typeof window !== "undefined") {
      if (isBlogFormNonEmpty(blogForm)) {
        console.log("Saving blog draft to localStorage:", blogForm);
        localStorage.setItem("blogFormDraft", JSON.stringify(blogForm));
      } else {
        localStorage.removeItem("blogFormDraft");
      }
    }
  }, [blogForm, isLoaded]);

  // Save project draft on change
  React.useEffect(() => {
    if (isLoaded && typeof window !== "undefined") {
      if (isProjectFormNonEmpty(projectForm)) {
        console.log("Saving project draft to localStorage:", projectForm);
        localStorage.setItem("projectFormDraft", JSON.stringify(projectForm));
      } else {
        localStorage.removeItem("projectFormDraft");
      }
    }
  }, [projectForm, isLoaded]);

  const fetchBlogs = async () => {
    try {
      const res = await fetch("/api/admin/blogs");
      if (res.ok) {
        const data = await res.json();
        setBlogs(data);
      }
    } catch (err) {
      console.error("Error fetching blogs:", err);
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/admin/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (err) {
      console.error("Error fetching projects:", err);
    }
  };

  // Auth actions
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (res.ok) {
        setIsLoggedIn(true);
        setIsInitialized(true);
        toast({
          title: "Success",
          description: isInitialized ? "Logged in successfully" : "Initial password set and logged in",
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Authentication failed",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    // Overwrite the cookie by setting maxAge: 0 or deleting via api
    // Simply fetch and clear or set empty cookie via client side
    document.cookie = "admin_session=; Path=/; Max-Age=0; SameSite=Strict";
    setIsLoggedIn(false);
    setPassword("");
    toast({
      title: "Logged Out",
      description: "You have been logged out.",
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Success",
          description: "Password updated successfully",
        });
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to update password",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (file: File) => {
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);

    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("image", file);

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(percent);
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          if (response.success && response.url) {
            setBlogForm((prev) => ({ ...prev, coverImage: response.url }));
            toast({
              title: "Success",
              description: "Image uploaded successfully",
            });
          } else {
            toast({
              title: "Error",
              description: response.error || "Upload failed",
              variant: "destructive",
            });
          }
        } catch (e) {
          toast({
            title: "Error",
            description: "Failed to parse upload response",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Error",
          description: `Upload failed: ${xhr.statusText}`,
          variant: "destructive",
        });
      }
      setUploading(false);
      setUploadProgress(null);
    });

    xhr.addEventListener("error", () => {
      toast({
        title: "Error",
        description: "Network error during upload",
        variant: "destructive",
      });
      setUploading(false);
      setUploadProgress(null);
    });

    xhr.open("POST", "/api/admin/upload");
    xhr.send(formData);
  };

  const handleLogoUpload = (file: File) => {
    if (!file) return;
    setLogoUploading(true);
    setLogoUploadProgress(0);

    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("image", file);

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setLogoUploadProgress(percent);
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          if (response.success && response.url) {
            setProjectForm((prev) => ({ ...prev, companyLogoImg: response.url }));
            toast({
              title: "Success",
              description: "Logo uploaded successfully",
            });
          } else {
            toast({
              title: "Error",
              description: response.error || "Upload failed",
              variant: "destructive",
            });
          }
        } catch (e) {
          toast({
            title: "Error",
            description: "Failed to parse upload response",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Error",
          description: `Upload failed: ${xhr.statusText}`,
          variant: "destructive",
        });
      }
      setLogoUploading(false);
      setLogoUploadProgress(null);
    });

    xhr.addEventListener("error", () => {
      toast({
        title: "Error",
        description: "Network error during upload",
        variant: "destructive",
      });
      setLogoUploading(false);
      setLogoUploadProgress(null);
    });

    xhr.open("POST", "/api/admin/upload");
    xhr.send(formData);
  };

  const handleSlideImageUpload = (file: File) => {
    if (!file) return;
    setSlideUploading(true);
    setSlideUploadProgress(0);

    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("image", file);

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setSlideUploadProgress(percent);
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          if (response.success && response.url) {
            setProjectForm((prev) => ({ ...prev, slideImgUrl: response.url }));
            toast({
              title: "Success",
              description: "Slide image uploaded successfully",
            });
          } else {
            toast({
              title: "Error",
              description: response.error || "Upload failed",
              variant: "destructive",
            });
          }
        } catch (e) {
          toast({
            title: "Error",
            description: "Failed to parse upload response",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Error",
          description: `Upload failed: ${xhr.statusText}`,
          variant: "destructive",
        });
      }
      setSlideUploading(false);
      setSlideUploadProgress(null);
    });

    xhr.addEventListener("error", () => {
      toast({
        title: "Error",
        description: "Network error during upload",
        variant: "destructive",
      });
      setSlideUploading(false);
      setSlideUploadProgress(null);
    });

    xhr.open("POST", "/api/admin/upload");
    xhr.send(formData);
  };

  // Blog CRUD actions
  const handleEditBlog = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/blogs?id=${id}`);
      if (res.ok) {
        const blog = await res.json();
        setBlogForm({
          id: blog.id,
          title: blog.title,
          description: blog.description,
          date: blog.date ? blog.date.split("T")[0] : "",
          tags: blog.tags ? blog.tags.join(", ") : "",
          coverImage: blog.cover_image || "",
          readingTime: blog.reading_time || 5,
          featured: blog.featured || false,
          content: blog.content || "",
        });
        setEditingBlogId(id);
        setCoverSource("url");
        setIsCreatingBlog(false);
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to load blog data for editing",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      ...blogForm,
      tags: blogForm.tags.split(",").map((t) => t.trim()).filter(Boolean),
      readingTime: Number(blogForm.readingTime),
    };

    const isEdit = !!editingBlogId;

    try {
      const res = await fetch("/api/admin/blogs", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Success",
          description: isEdit ? "Blog updated successfully" : "Blog created successfully",
        });
        setIsCreatingBlog(false);
        setEditingBlogId(null);
        setBlogForm({
          id: "",
          title: "",
          description: "",
          date: "",
          tags: "",
          coverImage: "",
          readingTime: 5,
          featured: false,
          content: "",
        });
        fetchBlogs();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to save blog",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBlog = async (id: string) => {
    if (!confirm("Are you sure you want to delete this blog?")) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/admin/blogs?id=${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast({
          title: "Deleted",
          description: "Blog post deleted successfully",
        });
        fetchBlogs();
      } else {
        const data = await res.json();
        toast({
          title: "Error",
          description: data.error || "Failed to delete blog",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Project CRUD actions
  const handleEditProject = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/projects?id=${id}`);
      if (res.ok) {
        const project = await res.json();
        setProjectForm({
          id: project.id,
          companyName: project.companyName || "",
          type: project.type || "Personal",
          category: project.category ? project.category.join(", ") : "",
          shortDescription: project.shortDescription || "",
          websiteLink: project.websiteLink || "",
          githubLink: project.githubLink || "",
          techStack: project.techStack ? project.techStack.join(", ") : "",
          startDate: project.startDate ? project.startDate.split("T")[0] : "",
          endDate: project.endDate ? project.endDate.split("T")[0] : "",
          companyLogoImg: project.companyLogoImg || "",
          pagesInfoArr: project.pagesInfoArr || [],
          paragraphs: project.paragraphs ? project.paragraphs.join("\n\n") : "",
          bullets: project.bullets ? project.bullets.join("\n") : "",
          slideTitle: "",
          slideDescription: "",
          slideImgUrl: "",
        });
        setEditingProjectId(id);
        setLogoSource("url");
        setIsCreatingProject(false);
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to load project data for editing",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Automatically save slide details currently typed in but not explicitly added
    let finalPagesInfoArr = [...projectForm.pagesInfoArr];
    if (projectForm.slideTitle && projectForm.slideTitle.trim()) {
      const page = {
        title: projectForm.slideTitle.trim(),
        description: projectForm.slideDescription ? projectForm.slideDescription.trim() : "",
        imgArr: projectForm.slideImgUrl && projectForm.slideImgUrl.trim() ? [projectForm.slideImgUrl.trim()] : [],
      };
      // Check if it already exists to avoid duplication
      const exists = finalPagesInfoArr.some(
        (p) => p.title === page.title && p.description === page.description
      );
      if (!exists) {
        finalPagesInfoArr.push(page);
      }
    }

    const payload = {
      ...projectForm,
      pagesInfoArr: finalPagesInfoArr,
      category: projectForm.category.split(",").map((c) => c.trim()).filter(Boolean),
      techStack: projectForm.techStack.split(",").map((t) => t.trim()).filter(Boolean),
      paragraphs: projectForm.paragraphs.split("\n\n").map((p) => p.trim()).filter(Boolean),
      bullets: projectForm.bullets.split("\n").map((b) => b.trim()).filter(Boolean),
    };

    const isEdit = !!editingProjectId;

    try {
      const res = await fetch("/api/admin/projects", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Success",
          description: isEdit ? "Project updated successfully" : "Project created successfully",
        });
        setIsCreatingProject(false);
        setEditingProjectId(null);
        setProjectForm({
          id: "",
          companyName: "",
          type: "Personal",
          category: "",
          shortDescription: "",
          websiteLink: "",
          githubLink: "",
          techStack: "",
          startDate: "",
          endDate: "",
          companyLogoImg: "",
          pagesInfoArr: [],
          paragraphs: "",
          bullets: "",
          slideTitle: "",
          slideDescription: "",
          slideImgUrl: "",
        });
        fetchProjects();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to save project",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!confirm("Are you sure you want to delete this project?")) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/admin/projects?id=${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast({
          title: "Deleted",
          description: "Project deleted successfully",
        });
        fetchProjects();
      } else {
        const data = await res.json();
        toast({
          title: "Error",
          description: data.error || "Failed to delete project",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddPageInfo = () => {
    if (!projectForm.slideTitle) return;
    const page = {
      title: projectForm.slideTitle,
      description: projectForm.slideDescription,
      imgArr: projectForm.slideImgUrl ? [projectForm.slideImgUrl] : [],
    };
    setProjectForm((prev) => ({
      ...prev,
      pagesInfoArr: [...prev.pagesInfoArr, page],
      slideTitle: "",
      slideDescription: "",
      slideImgUrl: "",
    }));
    setSlideImgSource("url");
  };

  const handleRemovePageInfo = (index: number) => {
    setProjectForm((prev) => ({
      ...prev,
      pagesInfoArr: prev.pagesInfoArr.filter((_, i) => i !== index),
    }));
  };

  // Login page layout
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Toaster />
        <Card className="w-full max-w-md bg-card border border-border shadow-lg">
          <CardHeader className="p-8 text-center border-b border-border">
            <CardTitle className="font-heading text-2xl">
              {isInitialized ? "Admin Authentication" : "Initial Admin Configuration"}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              {isInitialized
                ? "Enter your password to access dashboard settings"
                : "Please configure your initial master password below"}
            </p>
          </CardHeader>
          <CardContent className="p-8">
            <form onSubmit={handleAuth} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="master-password">Password</Label>
                <Input
                  id="master-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Authenticating..." : isInitialized ? "Sign In" : "Set Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Dashboard layout
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Toaster />
      {/* Top Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="font-heading text-xl font-bold tracking-tight">
              mariam azhari Admin
            </span>
          </div>
          <Button variant="ghost" className="gap-2" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </Button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Navigation Sidebar */}
        <aside className="space-y-2">
          <button
            onClick={() => {
              setActiveTab("blogs");
              setIsCreatingBlog(false);
              setEditingBlogId(null);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "blogs"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <FileText size={18} /> Blogs
          </button>
          <button
            onClick={() => {
              setActiveTab("projects");
              setIsCreatingProject(false);
              setEditingProjectId(null);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "projects"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Briefcase size={18} /> Projects
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "settings"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Settings size={18} /> Settings
          </button>
        </aside>

        {/* Content Panel */}
        <main className="md:col-span-3 space-y-6">
          {/* TAB: BLOGS */}
          {activeTab === "blogs" && (
            <>
              {isCreatingBlog || editingBlogId ? (
                // Add/Edit Form
                <Card className="border border-border relative">
                  {isRestoringDrafts && (
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-[2px] z-50 flex flex-col items-center justify-center space-y-3 rounded-lg">
                      <div className="relative w-10 h-10 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border-4 border-slate-100 dark:border-slate-800"></div>
                        <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"></div>
                      </div>
                      <span className="text-sm font-semibold text-muted-foreground animate-pulse">Loading saved drafts...</span>
                    </div>
                  )}
                  <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                    <CardTitle className="text-xl font-heading">
                      {editingBlogId ? "Edit Blog Post" : "Create Blog Post"}
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-2"
                      onClick={() => {
                        setIsCreatingBlog(false);
                        setEditingBlogId(null);
                        if (typeof window !== "undefined") {
                          localStorage.removeItem("blogFormDraft");
                        }
                        setBlogForm({
                          id: "",
                          title: "",
                          description: "",
                          date: "",
                          tags: "",
                          coverImage: "",
                          readingTime: 5,
                          featured: false,
                          content: "",
                        });
                      }}
                    >
                      <ArrowLeft size={16} /> Cancel
                    </Button>
                  </CardHeader>
                  <CardContent className="p-6">
                    <form onSubmit={handleSaveBlog} className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="blog-id">ID (slug) *</Label>
                          <Input
                            id="blog-id"
                            value={blogForm.id}
                            onChange={(e) =>
                              setBlogForm((prev) => ({ ...prev, id: e.target.value.toLowerCase().replace(/\s+/g, "-") }))
                            }
                            placeholder="my-blog-post"
                            required
                            disabled={!!editingBlogId}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="blog-title">Title *</Label>
                          <Input
                            id="blog-title"
                            value={blogForm.title}
                            onChange={(e) => setBlogForm((prev) => ({ ...prev, title: e.target.value }))}
                            placeholder="Tajweed rules explained"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="blog-description">Short Description *</Label>
                        <Input
                          id="blog-description"
                          value={blogForm.description}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, description: e.target.value }))}
                          placeholder="A quick overview of what this post is about"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="blog-date">Date *</Label>
                          <Input
                            id="blog-date"
                            type="date"
                            value={blogForm.date}
                            onChange={(e) => setBlogForm((prev) => ({ ...prev, date: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="blog-reading">Reading Time (mins)</Label>
                          <Input
                            id="blog-reading"
                            type="number"
                            value={blogForm.readingTime}
                            onChange={(e) => setBlogForm((prev) => ({ ...prev, readingTime: Number(e.target.value) }))}
                            min={1}
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-4 border border-border rounded-lg p-5 bg-muted/10">
                        <div className="flex items-center justify-between">
                          <Label className="text-base font-semibold">Cover Image</Label>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant={coverSource === "url" ? "default" : "outline"}
                              size="sm"
                              onClick={() => setCoverSource("url")}
                            >
                              Paste URL
                            </Button>
                            <Button
                              type="button"
                              variant={coverSource === "upload" ? "default" : "outline"}
                              size="sm"
                              onClick={() => setCoverSource("upload")}
                            >
                              Upload File
                            </Button>
                          </div>
                        </div>

                        {coverSource === "url" ? (
                          <div className="space-y-2">
                            <Label htmlFor="blog-cover">Direct Image URL</Label>
                            <Input
                              id="blog-cover"
                              value={blogForm.coverImage}
                              onChange={(e) => setBlogForm((prev) => ({ ...prev, coverImage: e.target.value }))}
                              placeholder="https://example.com/image.jpg"
                            />
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                              <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="blog-file-upload">Select Image File</Label>
                                <Input
                                  id="blog-file-upload"
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleImageUpload(file);
                                  }}
                                  disabled={uploading}
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                  Optimal dimensions: 1200 x 675 pixels (16:9 aspect ratio). Recommended formats: JPG, PNG, WebP. Maximum file size: 5MB.
                                </p>
                              </div>

                              <div className="flex flex-col items-center justify-center p-4 border border-dashed border-border rounded-lg min-h-[100px] bg-background">
                                {uploading ? (
                                  <div className="flex flex-col items-center justify-center space-y-2">
                                    <div className="relative w-12 h-12 flex items-center justify-center">
                                      <div className="absolute inset-0 rounded-full border-4 border-slate-100"></div>
                                      <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"></div>
                                    </div>
                                    <span className="text-xs font-semibold text-primary">{uploadProgress}%</span>
                                    <span className="text-[10px] text-muted-foreground">Uploading...</span>
                                  </div>
                                ) : blogForm.coverImage ? (
                                  <div className="flex flex-col items-center space-y-2">
                                    <div className="flex items-center gap-1 text-green-500 text-xs font-semibold">
                                      <Check size={14} /> Upload completed
                                    </div>
                                    <span className="text-[10px] text-muted-foreground truncate max-w-[150px] font-mono">
                                      {blogForm.coverImage.split("/").pop()}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">No file uploaded</span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {blogForm.coverImage && (
                          <div className="space-y-2">
                            <span className="text-xs font-semibold text-muted-foreground">Image Preview</span>
                            <div className="relative w-full h-[200px] rounded-lg overflow-hidden border border-border bg-muted">
                              <img
                                src={blogForm.coverImage}
                                alt="Cover preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="blog-tags">Tags (comma-separated)</Label>
                        <Input
                          id="blog-tags"
                          value={blogForm.tags}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, tags: e.target.value }))}
                          placeholder="Quran, Tajweed, Arabic"
                        />
                      </div>

                      <div className="flex items-center space-x-2">
                        <input
                          id="blog-featured"
                          type="checkbox"
                          checked={blogForm.featured}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, featured: e.target.checked }))}
                          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <Label htmlFor="blog-featured" className="cursor-pointer">
                          Featured Post (Show on Home Page)
                        </Label>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="blog-content">Content (Markdown) *</Label>
                        <Textarea
                          id="blog-content"
                          value={blogForm.content}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, content: e.target.value }))}
                          placeholder="Write your rich blog content here in markdown format..."
                          className="min-h-[350px] font-mono text-sm"
                          required
                        />
                      </div>

                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? "Saving..." : "Save Blog Post"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              ) : (
                // Blogs List
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold tracking-tight">Blog Posts</h2>
                    <Button
                      onClick={() => {
                        setBlogForm({
                          id: "",
                          title: "",
                          description: "",
                          date: "",
                          tags: "",
                          coverImage: "",
                          readingTime: 5,
                          featured: false,
                          content: "",
                        });
                        setEditingBlogId(null);
                        setCoverSource("url");
                        setIsCreatingBlog(true);
                      }}
                      className="gap-2"
                    >
                      <Plus size={16} /> New Blog
                    </Button>
                  </div>

                  {blogs.length === 0 ? (
                    <Card className="border border-border">
                      <CardContent className="p-8 text-center text-muted-foreground">
                        No blogs found. Click &quot;New Blog&quot; to create one.
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {blogs.map((blog) => (
                        <Card key={blog.id} className="border border-border hover:shadow transition-shadow">
                          <CardContent className="p-6 flex items-center justify-between">
                            <div className="space-y-1">
                              <h3 className="font-heading text-lg font-semibold">{blog.title}</h3>
                              <p className="text-sm text-muted-foreground">{blog.date}</p>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {blog.featured && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-accent/10 text-accent border border-accent/20">
                                    Featured
                                  </span>
                                )}
                                {blog.tags?.map((t: string) => (
                                  <span
                                    key={t}
                                    className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground border border-border"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => handleEditBlog(blog.id)}
                              >
                                <Edit size={16} />
                              </Button>
                              <Button
                                variant="destructive"
                                size="icon"
                                onClick={() => handleDeleteBlog(blog.id)}
                              >
                                <Trash size={16} />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB: PROJECTS */}
          {activeTab === "projects" && (
            <>
              {isCreatingProject || editingProjectId ? (
                // Add/Edit Form
                <Card className="border border-border relative">
                  {isRestoringDrafts && (
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-[2px] z-50 flex flex-col items-center justify-center space-y-3 rounded-lg">
                      <div className="relative w-10 h-10 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border-4 border-slate-100 dark:border-slate-800"></div>
                        <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"></div>
                      </div>
                      <span className="text-sm font-semibold text-muted-foreground animate-pulse">Loading saved drafts...</span>
                    </div>
                  )}
                  <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                    <CardTitle className="text-xl font-heading">
                      {editingProjectId ? "Edit Project" : "Create Project"}
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-2"
                      onClick={() => {
                        setIsCreatingProject(false);
                        setEditingProjectId(null);
                        if (typeof window !== "undefined") {
                          localStorage.removeItem("projectFormDraft");
                        }
                        setProjectForm({
                          id: "",
                          companyName: "",
                          type: "Personal",
                          category: "",
                          shortDescription: "",
                          websiteLink: "",
                          githubLink: "",
                          techStack: "",
                          startDate: "",
                          endDate: "",
                          companyLogoImg: "",
                          pagesInfoArr: [],
                          paragraphs: "",
                          bullets: "",
                          slideTitle: "",
                          slideDescription: "",
                          slideImgUrl: "",
                        });
                      }}
                    >
                      <ArrowLeft size={16} /> Cancel
                    </Button>
                  </CardHeader>
                  <CardContent className="p-6">
                    <form onSubmit={handleSaveProject} className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="project-id">ID (slug) *</Label>
                          <Input
                            id="project-id"
                            value={projectForm.id}
                            onChange={(e) =>
                              setProjectForm((prev) => ({
                                ...prev,
                                id: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                              }))
                            }
                            placeholder="quran-blog-platform"
                            required
                            disabled={!!editingProjectId}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="project-name">Project Name *</Label>
                          <Input
                            id="project-name"
                            value={projectForm.companyName}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, companyName: e.target.value }))}
                            placeholder="Quran & Islamic Learning Blog"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="project-type">Type *</Label>
                          <select
                            id="project-type"
                            value={projectForm.type}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, type: e.target.value }))}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            required
                          >
                            <option value="Personal">Personal</option>
                            <option value="Professional">Professional</option>
                            <option value="Educational">Educational</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-4 border border-border rounded-lg p-5 bg-muted/10">
                        <div className="flex items-center justify-between">
                          <Label className="text-base font-semibold">Logo Image *</Label>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant={logoSource === "url" ? "default" : "outline"}
                              size="sm"
                              onClick={() => setLogoSource("url")}
                            >
                              Paste URL
                            </Button>
                            <Button
                              type="button"
                              variant={logoSource === "upload" ? "default" : "outline"}
                              size="sm"
                              onClick={() => setLogoSource("upload")}
                            >
                              Upload File
                            </Button>
                          </div>
                        </div>

                        {logoSource === "url" ? (
                          <div className="space-y-2">
                            <Label htmlFor="project-logo">Direct Logo Image URL</Label>
                            <Input
                              id="project-logo"
                              value={projectForm.companyLogoImg}
                              onChange={(e) => setProjectForm((prev) => ({ ...prev, companyLogoImg: e.target.value }))}
                              placeholder="https://example.com/logo.png"
                              required
                            />
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                              <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="project-logo-upload">Select Logo File</Label>
                                <Input
                                  id="project-logo-upload"
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleLogoUpload(file);
                                  }}
                                  disabled={logoUploading}
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                  Optimal dimensions: 120 x 120 pixels (1:1 ratio preferred). Recommended formats: PNG, JPG, WebP. Maximum size: 2MB.
                                </p>
                              </div>

                              <div className="flex flex-col items-center justify-center p-4 border border-dashed border-border rounded-lg min-h-[100px] bg-background">
                                {logoUploading ? (
                                  <div className="flex flex-col items-center justify-center space-y-2">
                                    <div className="relative w-12 h-12 flex items-center justify-center">
                                      <div className="absolute inset-0 rounded-full border-4 border-slate-100"></div>
                                      <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"></div>
                                    </div>
                                    <span className="text-xs font-semibold text-primary">{logoUploadProgress}%</span>
                                    <span className="text-[10px] text-muted-foreground">Uploading...</span>
                                  </div>
                                ) : projectForm.companyLogoImg ? (
                                  <div className="flex flex-col items-center space-y-2">
                                    <div className="flex items-center gap-1 text-green-500 text-xs font-semibold">
                                      <Check size={14} /> Upload completed
                                    </div>
                                    <span className="text-[10px] text-muted-foreground truncate max-w-[150px] font-mono">
                                      {projectForm.companyLogoImg.split("/").pop()}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">No file uploaded</span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {projectForm.companyLogoImg && (
                          <div className="space-y-2">
                            <span className="text-xs font-semibold text-muted-foreground">Logo Preview</span>
                            <div className="flex items-center justify-start">
                              <div className="relative w-[80px] h-[80px] rounded-lg overflow-hidden border border-border bg-white flex items-center justify-center p-2">
                                <img
                                  src={projectForm.companyLogoImg}
                                  alt="Logo preview"
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="project-short-desc">Short Description *</Label>
                        <Input
                          id="project-short-desc"
                          value={projectForm.shortDescription}
                          onChange={(e) => setProjectForm((prev) => ({ ...prev, shortDescription: e.target.value }))}
                          placeholder="A comprehensive Islamic platform dedicated to Quran memorization..."
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="project-web-link">Website Link</Label>
                          <Input
                            id="project-web-link"
                            value={projectForm.websiteLink}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, websiteLink: e.target.value }))}
                            placeholder="https://yourwebsite.com"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="project-git-link">GitHub Link</Label>
                          <Input
                            id="project-git-link"
                            value={projectForm.githubLink}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, githubLink: e.target.value }))}
                            placeholder="https://github.com/..."
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="project-categories">Categories (comma-separated)</Label>
                          <Input
                            id="project-categories"
                            value={projectForm.category}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, category: e.target.value }))}
                            placeholder="Islamic Education, Quran Learning"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="project-tech">Tech Stack (comma-separated)</Label>
                          <Input
                            id="project-tech"
                            value={projectForm.techStack}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, techStack: e.target.value }))}
                            placeholder="Next.js, React, Tailwind CSS"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="project-start">Start Date *</Label>
                          <Input
                            id="project-start"
                            type="date"
                            value={projectForm.startDate}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, startDate: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="project-end">End Date *</Label>
                          <Input
                            id="project-end"
                            type="date"
                            value={projectForm.endDate}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, endDate: e.target.value }))}
                            required
                          />
                        </div>
                      </div>

                      {/* Pages Info Section */}
                      <div className="space-y-4 border-t border-border pt-6">
                        <h4 className="font-heading text-lg font-semibold">Pages Info Slides</h4>
                        <div className="space-y-4">
                          {projectForm.pagesInfoArr.map((page, index) => (
                            <div key={index} className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
                              <div>
                                <p className="font-medium text-sm">{page.title}</p>
                                <p className="text-xs text-muted-foreground">{page.description}</p>
                                <p className="text-[10px] text-muted-foreground font-mono mt-1">Image: {page.imgArr?.[0]}</p>
                              </div>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => handleRemovePageInfo(index)}
                              >
                                Remove
                              </Button>
                            </div>
                          ))}
                        </div>

                        {/* Add Page Info Slide */}
                        <div className="p-4 rounded-lg border border-border bg-muted/10 space-y-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Add Slide</p>
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label className="text-xs">Slide Title *</Label>
                                <Input
                                  placeholder="e.g. Home Page"
                                  value={projectForm.slideTitle}
                                  onChange={(e) => setProjectForm((prev) => ({ ...prev, slideTitle: e.target.value }))}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label className="text-xs">Slide Description</Label>
                                <Input
                                  placeholder="e.g. Overview of the learning dashboard"
                                  value={projectForm.slideDescription}
                                  onChange={(e) => setProjectForm((prev) => ({ ...prev, slideDescription: e.target.value }))}
                                />
                              </div>
                            </div>

                            {/* Slide Image selection */}
                            <div className="space-y-4 border border-border rounded-lg p-4 bg-muted/5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">Slide Image</Label>
                                <div className="flex gap-2">
                                  <Button
                                    type="button"
                                    variant={slideImgSource === "url" ? "default" : "outline"}
                                    size="sm"
                                    className="h-7 px-2 text-[10px]"
                                    onClick={() => setSlideImgSource("url")}
                                  >
                                    Paste URL
                                  </Button>
                                  <Button
                                    type="button"
                                    variant={slideImgSource === "upload" ? "default" : "outline"}
                                    size="sm"
                                    className="h-7 px-2 text-[10px]"
                                    onClick={() => setSlideImgSource("upload")}
                                  >
                                    Upload File
                                  </Button>
                                </div>
                              </div>

                              {slideImgSource === "url" ? (
                                <div className="space-y-2">
                                  <Input
                                    placeholder="Direct Slide Image URL"
                                    value={projectForm.slideImgUrl}
                                    onChange={(e) => setProjectForm((prev) => ({ ...prev, slideImgUrl: e.target.value }))}
                                    className="h-9 text-xs"
                                  />
                                </div>
                              ) : (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                    <div className="md:col-span-2 space-y-2">
                                      <Input
                                        id="slide-image-upload"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) handleSlideImageUpload(file);
                                        }}
                                        disabled={slideUploading}
                                        className="h-9 text-xs"
                                      />
                                      <p className="text-[10px] text-muted-foreground mt-0.5">
                                        Optimal dimensions: 1200 x 675 pixels (16:9). Recommended formats: JPG, PNG, WebP. Maximum size: 5MB.
                                      </p>
                                    </div>

                                    <div className="flex flex-col items-center justify-center p-2 border border-dashed border-border rounded-lg min-h-[70px] bg-background">
                                      {slideUploading ? (
                                        <div className="flex flex-col items-center justify-center space-y-1">
                                          <div className="relative w-8 h-8 flex items-center justify-center">
                                            <div className="absolute inset-0 rounded-full border-2 border-slate-100"></div>
                                            <div className="absolute inset-0 rounded-full border-2 border-t-primary animate-spin"></div>
                                          </div>
                                          <span className="text-[10px] font-semibold text-primary">{slideUploadProgress}%</span>
                                        </div>
                                      ) : projectForm.slideImgUrl ? (
                                        <div className="flex flex-col items-center space-y-1">
                                          <div className="flex items-center gap-1 text-green-500 text-[10px] font-semibold">
                                            <Check size={12} /> Uploaded
                                          </div>
                                          <span className="text-[8px] text-muted-foreground truncate max-w-[120px] font-mono">
                                            {projectForm.slideImgUrl.split("/").pop()}
                                          </span>
                                        </div>
                                      ) : (
                                        <span className="text-[10px] text-muted-foreground">No file</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {projectForm.slideImgUrl && (
                                <div className="space-y-1">
                                  <span className="text-[10px] font-semibold text-muted-foreground">Slide Image Preview</span>
                                  <div className="relative w-full h-[120px] rounded-lg overflow-hidden border border-border bg-muted">
                                    <img
                                      src={projectForm.slideImgUrl}
                                      alt="Slide preview"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                          <Button type="button" variant="outline" size="sm" className="w-full gap-2" onClick={handleAddPageInfo}>
                            <Plus size={14} /> Add Slide Item
                          </Button>
                        </div>
                      </div>

                      {/* Content Paragraphs / Bullets */}
                      <div className="space-y-4 border-t border-border pt-6">
                        <h4 className="font-heading text-lg font-semibold">Project Content details (saved to GitHub)</h4>
                        <div className="space-y-2">
                          <Label htmlFor="project-paragraphs">Paragraphs (Separate paragraphs with 2 empty lines)</Label>
                          <Textarea
                            id="project-paragraphs"
                            value={projectForm.paragraphs}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, paragraphs: e.target.value }))}
                            placeholder="This platform was created to help Muslims learn...&#10;&#10;The website combines Quran memorization with..."
                            className="min-h-[150px]"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="project-bullets">Bullets (Separate bullets with new lines)</Label>
                          <Textarea
                            id="project-bullets"
                            value={projectForm.bullets}
                            onChange={(e) => setProjectForm((prev) => ({ ...prev, bullets: e.target.value }))}
                            placeholder="Developed memorization program&#10;Created Tajweed rules courses"
                            className="min-h-[150px]"
                            required
                          />
                        </div>
                      </div>

                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? "Saving..." : "Save Project"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              ) : (
                // Projects List
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold tracking-tight">Projects</h2>
                    <Button
                      onClick={() => {
                        setProjectForm({
                          id: "",
                          companyName: "",
                          type: "Personal",
                          category: "",
                          shortDescription: "",
                          websiteLink: "",
                          githubLink: "",
                          techStack: "",
                          startDate: "",
                          endDate: "",
                          companyLogoImg: "",
                          pagesInfoArr: [],
                          paragraphs: "",
                          bullets: "",
                          slideTitle: "",
                          slideDescription: "",
                          slideImgUrl: "",
                        });
                        setEditingProjectId(null);
                        setLogoSource("url");
                        setIsCreatingProject(true);
                      }}
                      className="gap-2"
                    >
                      <Plus size={16} /> New Project
                    </Button>
                  </div>

                  {projects.length === 0 ? (
                    <Card className="border border-border">
                      <CardContent className="p-8 text-center text-muted-foreground">
                        No projects found. Click &quot;New Project&quot; to create one.
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {projects.map((project) => (
                        <Card key={project.id} className="border border-border hover:shadow transition-shadow">
                          <CardContent className="p-6 flex items-center justify-between">
                            <div className="space-y-1">
                              <h3 className="font-heading text-lg font-semibold">{project.company_name}</h3>
                              <p className="text-sm text-muted-foreground">{project.type} &bull; {project.start_date} to {project.end_date}</p>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {project.category?.map((c: string) => (
                                  <span
                                    key={c}
                                    className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground border border-border"
                                  >
                                    {c}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => handleEditProject(project.id)}
                              >
                                <Edit size={16} />
                              </Button>
                              <Button
                                variant="destructive"
                                size="icon"
                                onClick={() => handleDeleteProject(project.id)}
                              >
                                <Trash size={16} />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB: SETTINGS */}
          {activeTab === "settings" && (
            <>
              <Card className="border border-border">
              <CardHeader className="border-b border-border">
                <CardTitle className="font-heading text-xl">Change Master Password</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Change the password required to access this admin panel dashboard.
                </p>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current-pass">Current Password</Label>
                    <Input
                      id="current-pass"
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-pass">New Password</Label>
                    <Input
                      id="new-pass"
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-pass">Confirm New Password</Label>
                    <Input
                      id="confirm-pass"
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Updating..." : "Update Password"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="border border-border mt-6">
              <CardHeader className="border-b border-border">
                <CardTitle className="font-heading text-xl">Resume Configuration</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Configure the resume link or upload a resume image that users will see when they visit the Resume page.
                </p>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleSaveResumeLink} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">Resume Source</Label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={resumeSource === "url" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setResumeSource("url")}
                      >
                        Paste URL
                      </Button>
                      <Button
                        type="button"
                        variant={resumeSource === "upload" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setResumeSource("upload")}
                      >
                        Upload Image
                      </Button>
                    </div>
                  </div>

                  {resumeSource === "url" ? (
                    <div className="space-y-2">
                      <Label htmlFor="resume-link">Direct URL (e.g. Google Drive PDF, Dropbox, GitHub)</Label>
                      <Input
                        id="resume-link"
                        value={resumeLink}
                        onChange={(e) => setResumeLink(e.target.value)}
                        placeholder="https://drive.google.com/file/d/.../view"
                        required
                      />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                        <div className="md:col-span-2 space-y-2">
                          <Label htmlFor="resume-file-upload">Select Resume Image</Label>
                          <Input
                            id="resume-file-upload"
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleResumeUpload(file);
                            }}
                            disabled={resumeUploading}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Supported image formats: JPG, PNG, WebP. Maximum size: 5MB.
                          </p>
                        </div>

                        <div className="flex flex-col items-center justify-center p-4 border border-dashed border-border rounded-lg min-h-[100px] bg-background">
                          {resumeUploading ? (
                            <div className="flex flex-col items-center justify-center space-y-2">
                              <div className="relative w-12 h-12 flex items-center justify-center">
                                <div className="absolute inset-0 rounded-full border-4 border-slate-100"></div>
                                <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"></div>
                              </div>
                              <span className="text-xs font-semibold text-primary">{resumeUploadProgress}%</span>
                            </div>
                          ) : resumeLink ? (
                            <div className="flex flex-col items-center space-y-2">
                              <div className="flex items-center gap-1 text-green-500 text-xs font-semibold">
                                <Check size={14} /> Uploaded
                              </div>
                              <span className="text-[10px] text-muted-foreground truncate max-w-[150px] font-mono">
                                {resumeLink.split("/").pop()}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">No file</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {resumeLink && (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-muted-foreground">Active Link:</span>
                      <a href={resumeLink} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline break-all block">
                        {resumeLink}
                      </a>
                    </div>
                  )}

                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Saving..." : "Save Resume Link"}
                  </Button>
                </form>
              </CardContent>
            </Card>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
