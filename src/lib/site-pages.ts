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
    path: "/explorations",
    title: "Explorations",
    description: "The studios and computational environments SREDSOL builds.",
  },
  {
    path: "/technology",
    title: "Technology",
    description: "The methods and technologies behind SREDSOL systems.",
  },
  {
    path: "/thinking",
    title: "Thinking",
    description: "Essays and research notes from SREDSOL.",
  },
  {
    path: "/lab",
    title: "Lab",
    description: "A simulated oscilloscope to try in the browser.",
  },
  {
    path: "/company",
    title: "Company",
    description: "SREDSOL's philosophy, principles and mission.",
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
