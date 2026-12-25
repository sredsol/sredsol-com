import { siteConfig } from "../config/site.config";

export interface SitePage {
  path: string;
  title: string;
  description: string;
}

/** Fixed public pages, shared by the sitemap, llms.txt, search and social images. */
export const sitePages: SitePage[] = [
  { path: "/", title: siteConfig.name, description: siteConfig.description },
  {
    path: "/studios",
    title: "Studios",
    description: "How students explore in LearningOS Studios: eight ways to build, test and explain ideas.",
  },
  {
    path: "/learning-os",
    title: "LearningOS",
    description:
      "How a school runs exploration, from a teacher's question to shared knowledge.",
  },
  {
    path: "/for-schools",
    title: "For Schools",
    description:
      "What LearningOS includes for a school, how it is installed and who does what.",
  },
  {
    path: "/technology",
    title: "Technology",
    description:
      "How LearningOS runs on a school campus: three computers, offline use and limits on AI.",
  },
  {
    path: "/research",
    title: "Research",
    description: "Essays, reports and curriculum notes from SREDSOL.",
  },
  {
    path: "/company",
    title: "Company",
    description:
      "What SREDSOL believes about learning, what it builds and how to work with it.",
  },
  {
    path: "/partnerships",
    title: "Partnerships",
    description:
      "How schools, teacher educators, and technology and content partners can work with SREDSOL.",
  },
  {
    path: "/contact",
    title: "Contact",
    description: "Get in touch with SREDSOL.",
  },
  {
    path: "/privacy",
    title: "Privacy",
    description: "How this website handles your data.",
  },
  {
    path: "/terms",
    title: "Terms of use",
    description: "Terms for using the SREDSOL website.",
  },
];

export const absoluteUrl = (path: string) =>
  `${siteConfig.url}${path === "/" ? "/" : path}`;
