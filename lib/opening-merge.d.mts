import type { Opening, OpeningSnapshot } from "./openings";
export function isEarly(level: string): boolean;
export function sortOpenings(a: Opening, b: Opening): number;
export function activeJobs(snapshot: OpeningSnapshot, discovered: {generatedAt: string | null; jobs: Opening[]}, now: number): Opening[];
