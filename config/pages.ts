import { ValidPages } from "./constants";

type PagesConfig = {
  [key in ValidPages]: {
    title: string;
    description: string;
    metadata: {
      title: string;
      description: string;
    };
    // featuredDescription: string;
  };
};

export const pagesConfig: PagesConfig = {
  home: {
    title: "Home",
    description: "Welcome to my portfolio website.",
    metadata: {
      title: "Home",
      description: "mariam azhari's portfolio website.",
    },
  },
  skills: {
    title: "Skills",
    description: "Key skills that define my professional identity.",
    metadata: {
      title: "Skills",
      description:
        "mariam azhari's key skills that define her professional identity.",
    },
  },
  projects: {
    title: "Projects",
    description: "Showcasing impactful projects and achievements.",
    metadata: {
      title: "Projects",
      description: "mariam azhari's projects and teaching materials.",
    },
  },
  contact: {
    title: "Contact",
    description: "Let's connect and explore collaborations.",
    metadata: {
      title: "Contact",
      description: "Contact mariam azhari.",
    },
  },
  contributions: {
    title: "Contributions",
    description: "Community involvement and contributions.",
    metadata: {
      title: "Contributions",
      description:
        "mariam azhari's community involvement and contributions.",
    },
  },
  resume: {
    title: "Resume",
    description: "mariam azhari's resume.",
    metadata: {
      title: "Resume",
      description: "mariam azhari's resume.",
    },
  },
  blogs: {
    title: "Blogs",
    description:
      "Thoughts on teaching Arabic, Quran, and Tajweed.",
    metadata: {
      title: "Blogs",
      description:
        "mariam azhari's blog — thoughts on teaching Arabic, Quran, and Tajweed.",
    },
  },
  experience: {
    title: "Experience",
    description: "Teaching journey and career timeline.",
    metadata: {
      title: "Experience",
      description:
        "mariam azhari's teaching journey and experience timeline.",
    },
  },
};
