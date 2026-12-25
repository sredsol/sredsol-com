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
    path: "/research",
    title: "Research",
    description: "Essays, reports and curriculum notes from SREDSOL.",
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

/** Public only once a programme is published, so it is not in the list above. */
export const programmesPage: SitePage = {
  path: "/programmes",
  title: "Programmes",
  description: "Services and programmes for schools, teachers and organisations.",
};

export const absoluteUrl = (path: string) =>
  `${siteConfig.url}${path === "/" ? "/" : path}`;
