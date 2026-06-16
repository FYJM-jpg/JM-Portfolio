/** Shared types + mappers — single source: data/projects.json via /api/admin */

export interface JsonProject {
  id: string;
  name: string;
  role?: string;
  org?: string;
  period?: string;
  type?: string;
  domain?: string[];
  tech_stack?: string[];
  desc?: string;
  highlights?: string[];
  status?: string;
  scope?: "work" | "personal";
  portfolio_url?: string;
  star?: Record<string, unknown>;
  achievements?: string[];
  skills_demonstrated?: string[];
  jd_tags?: string[];
  /** false = hidden on site; omitted or true = shown */
  visible?: boolean;
}

export interface SiteProfile {
  name: string;
  title: string;
  email?: string;
  phone?: string;
  location: string;
  education: string;
  summary: string;
}

export interface Project {
  id?: string;
  name: string;
  desc: string;
  tags: string[];
  link?: string;
  status?: "Live" | "WIP" | "Beta" | "Done";
  highlight?: boolean;
  scope?: "work" | "personal";
}

export interface JourneyItem {
  id: string;
  title: string;
  subtitle: string;
  period: string;
  tags?: string[];
  isCurrent?: boolean;
  /** false = hidden on site; omitted or true = shown */
  visible?: boolean;
}

export function isJourneyVisible(item: JourneyItem): boolean {
  return item.visible !== false;
}

export function isProjectVisible(p: JsonProject): boolean {
  return p.visible !== false;
}

export interface SiteData {
  hero: {
    name: string;
    fullTitle: string;
    location: string;
    taglines: string[];
    about: string[];
    badges: string[];
    stats: { label: string; value: string }[];
  };
  links: { label: string; href: string; icon: string }[];
  about: string[];
  skills: string[];
  footer: string;
}

export interface DataStore {
  version: string;
  owner: string;
  updated: string;
  profile: SiteProfile;
  site?: SiteData;
  journey?: JourneyItem[];
  projects: JsonProject[];
}

const HIGHLIGHT_IDS = new Set(["p010", "p006"]);

export function toCardProject(p: JsonProject): Project | null {
  if (!isProjectVisible(p)) return null;
  if (p.scope !== "work" && p.scope !== "personal") return null;

  const tags = [
    ...(p.domain ?? []).slice(0, 4),
    ...(p.tech_stack ?? []).slice(0, 2),
  ];

  return {
    id: p.id,
    name: p.name,
    desc: p.desc || p.highlights?.[0] || "",
    tags,
    link: p.portfolio_url || undefined,
    status:
      p.status === "Live" ||
      p.status === "Beta" ||
      p.status === "WIP" ||
      p.status === "Done"
        ? p.status
        : "WIP",
    highlight: HIGHLIGHT_IDS.has(p.id),
    scope: p.scope,
  };
}

export function mapToCardProjects(projects: JsonProject[]): Project[] {
  return projects.map(toCardProject).filter((p): p is Project => p !== null);
}

export function summaryToAboutLines(summary: string, max = 4): string[] {
  return summary
    .split(/[。！\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max)
    .map((s) => `> ${s}${s.endsWith("。") ? "" : "。"}`);
}

export async function fetchSiteData(): Promise<DataStore> {
  const res = await fetch("/api/admin", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load site data");
  const json = await res.json();
  if (!json.ok || !json.data) throw new Error(json.error || "Invalid response");
  return json.data as DataStore;
}
