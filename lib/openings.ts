import type { CompanyGroup } from "./types";

export type OpeningLevel = "Apprenticeship" | "Internship" | "Graduate / Entry-level" | "Associate" | "Other";
export interface Opening {
  id: string;
  sourceId: string;
  company: string;
  group: CompanyGroup;
  title: string;
  location: string;
  level: OpeningLevel;
  employment: string;
  url: string;
  publishedAt: string | null;
  firstSeen: string;
  lastSeen: string;
}
export interface OpeningSource {
  id: string;
  name: string;
  status: "ok" | "unavailable";
  lastChecked: string;
  count: number;
}
export interface OpeningSnapshot {
  generatedAt: string | null;
  sources: OpeningSource[];
  jobs: Opening[];
}
