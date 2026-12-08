export type CompanyGroup = "mnc" | "midscale" | "startup";
export type LinkStatus = "unchecked" | "ok" | "redirected" | "broken";

export interface Company {
  id: string;
  name: string;
  careersUrl: string;
  category: string;
  businessType: string;
  region: string;
  group: CompanyGroup;
  lastVerified: string | null; // YYYY-MM-DD, set by the link checker
  status: LinkStatus;
}

export const TYPE_LABELS: Record<CompanyGroup, string> = {
  mnc: "MNC",
  midscale: "Mid-scale",
  startup: "Startup",
};
