import { Metadata } from "next";

import PageContainer from "@/components/common/page-container";
import ProjectCard from "@/components/projects/project-card";
import { ResponsiveTabs } from "@/components/ui/responsive-tabs";
import { pagesConfig } from "@/config/pages";
import { getProjects } from "@/lib/db";

export const metadata: Metadata = {
  title: pagesConfig.projects.metadata.title,
  description: pagesConfig.projects.metadata.description,
};

const renderContent = (tabVal: string, projects: any[]) => {
  let projectArr = projects;
  if (tabVal === "personal") {
    projectArr = projectArr.filter((val) => val.type === "Personal");
  } else if (tabVal === "professional") {
    projectArr = projectArr.filter((val) => val.type === "Professional");
  } else if (tabVal === "educational") {
    projectArr = projectArr.filter((val) => val.type === "Educational");
  }

  return (
    <div className="mx-auto my-4 grid justify-center gap-4 sm:grid-cols-2 lg:grid-cols-3 static items-stretch">
      {projectArr.map((project) => (
        <ProjectCard project={project} key={project.id} />
      ))}
    </div>
  );
};

export default async function ProjectsPage() {
  const projects = await getProjects();

  const tabItems = [
    {
      value: "all",
      label: "All",
      content: renderContent("all", projects),
    },
    {
      value: "personal",
      label: "Personal",
      content: renderContent("personal", projects),
    },
    {
      value: "professional",
      label: "Professional",
      content: renderContent("professional", projects),
    },
    {
      value: "educational",
      label: "Educational",
      content: renderContent("educational", projects),
    },
  ];

  return (
    <PageContainer
      title={pagesConfig.projects.title}
      description={pagesConfig.projects.description}
    >
      <ResponsiveTabs items={tabItems} defaultValue="all" />
    </PageContainer>
  );
}
