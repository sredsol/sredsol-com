/**
 * Navigation configuration — Centralized navigation structure
 * Defines main navigation links and footer sections
 * Used by Header and Footer components for consistent navigation
 */

export interface NavItem {
  /** Navigation link URL */
  href: string;
  /** Translation key for localized label */
  labelKey: string;
  /** Optional icon name for icon-only navigation items */
  icon?: string;
  /** Whether this is an external link (opens in new tab) */
  external?: boolean;
  /** Sub-navigation items for dropdown menus */
  children?: NavItem[];
}

/**
 * Main navigation items for header.
 */
export const mainNav: NavItem[] = [
  { href: "/learning-os", labelKey: "nav.learningOs" },
  { href: "/studios", labelKey: "nav.studios" },
  { href: "/for-schools", labelKey: "nav.forSchools" },
  { href: "/partnerships", labelKey: "nav.partnerships" },
  { href: "/research", labelKey: "nav.research" },
  { href: "/company", labelKey: "nav.company" },
] as const;

/** The button in the header and the mobile menu. */
export const proposalLink: NavItem = {
  href: "/contact?about=school#enquiry",
  labelKey: "nav.proposal",
};

/** Footer navigation grouped by section */
export const footerNav = {
  /** The product */
  learningOs: [
    { href: "/learning-os", labelKey: "footer.overview" },
    { href: "/studios", labelKey: "nav.studios" },
    { href: "/for-schools", labelKey: "nav.forSchools" },
    { href: "/for-schools#services", labelKey: "footer.services" },
    { href: "/technology", labelKey: "footer.technology" },
  ] as const,
  /** Company links */
  company: [
    { href: "/company", labelKey: "footer.about" },
    { href: "/partnerships", labelKey: "footer.partnerships" },
    { href: "/research", labelKey: "nav.research" },
    { href: "/contact", labelKey: "footer.contact" },
  ] as const,
  /** Legal pages and terms */
  legal: [
    { href: "/privacy", labelKey: "footer.privacy" },
    { href: "/terms", labelKey: "footer.terms" },
  ] as const,
  /** Social media and ecosystem links */
  social: [
    {
      href: "https://github.com/sredsol",
      labelKey: "footer.github",
    },
    { href: "https://x.com/sredsol", labelKey: "footer.twitter" },
    {
      href: "https://linkedin.com/company/sredsol",
      labelKey: "footer.linkedin",
    },
  ] as const,
} as const;

/** Helper function to get navigation items by section */
export function getFooterNav(section: keyof typeof footerNav): NavItem[] {
  return footerNav[section] as unknown as NavItem[];
}

