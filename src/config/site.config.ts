/**
 * Site configuration: the source of truth for site-wide metadata and branding.
 */

/** Site configuration interface */
export interface SiteConfig {
  /* Core site metadata */
  url: string;
  name: string;
  description: string;
  author: string;
  email: string;

  /* Social media and contact links */
  socialLinks: Array<{
    platform: string;
    url: string;
    icon?: string;
    label?: string;
  }>;

  /* Header configuration */
  header: {
    showSocialLinks: boolean;
    twitter?: string;
  };

  /* Search engine verification */
  verification: {
    google: string;
    bing: string;
  };

  /* Article features */
  articleFeatures: {
    toc: {
      enabled: boolean;
      layout: "sidebar" | "inline" | "none";
      sidebarPosition: "left" | "right";
      minHeadings: number;
      maxDepth: number;
    };
    comments: { enabled: boolean };
  };

  /* Branding configuration */
  branding: {
    colors: {
      primary: string;
      secondary: string;
      accent: string;
      background: string;
      foreground: string;
      border: string;
      ring: string;
    };
    favicon: string;
  };

  /* i18n configuration */
  i18n: {
    enabled: boolean;
    locales: string[];
    defaultLocale: string;
    routing: { prefixDefaultLocale: boolean };
  };
}

export const siteConfig: SiteConfig = {
  /* Core configuration — single source of truth for canonical/OG/sitemap/llms.txt. */
  url: "https://sredsol.com",
  name: "SREDSOL",
  description:
    "Technology for Exploration — We build computational systems, interactive instruments, and intelligent tools for learning, observation, and creation.",
  author: "SREDSOL",
  email: "contact@sredsol.com",

  /* Social links */
  socialLinks: [
    {
      platform: "github",
      url: "https://github.com/sredsol",
      label: "GitHub",
    },
    {
      platform: "twitter",
      url: "https://x.com/sredsol",
      label: "X (Twitter)",
    },
    {
      platform: "linkedin",
      url: "https://linkedin.com/company/sredsol",
      label: "LinkedIn",
    },
    { platform: "email", url: "mailto:contact@sredsol.com", label: "Email" },
  ],

  /* Header settings */
  header: {
    showSocialLinks: true,
    twitter: "@sredsol",
  },

  /* Search engine verification */
  verification: {
    google: "",
    bing: "",
  },

  /* Article features */
  articleFeatures: {
    toc: {
      enabled: true,
      layout: "sidebar",
      sidebarPosition: "right",
      minHeadings: 2,
      maxDepth: 3,
    },
    comments: { enabled: false },
  },

  /* Branding */
  branding: {
    colors: {
      primary: "#171717",
      secondary: "#737373",
      accent: "#404040",
      background: "#ffffff",
      foreground: "#171717",
      border: "#e5e5e5",
      ring: "#171717",
    },
    favicon: "/favicon.svg",
  },

  /* i18n configuration (matches i18n.config.ts) */
  i18n: {
    enabled: true,
    locales: ["en"],
    defaultLocale: "en",
    routing: { prefixDefaultLocale: false },
  },
} as const;

export default siteConfig;

